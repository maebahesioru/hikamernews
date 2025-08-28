import { VercelRequest, VercelResponse } from '@vercel/node';
import { redis } from '../../src/lib/redis.js';

// データ型定義
interface CommentRating {
  empathy: number;
  understanding: number;
  hmm: number;
}

// コメント評価の取得（パイプライン化）
async function getCommentRatings(commentId: string): Promise<CommentRating> {
  const pipeline = redis.pipeline();
  pipeline.get(`comment:ratings:${commentId}:empathy`);
  pipeline.get(`comment:ratings:${commentId}:understanding`);
  pipeline.get(`comment:ratings:${commentId}:hmm`);
  
  const [empathy, understanding, hmm] = await pipeline.exec();
  
  return {
    empathy: typeof empathy === 'number' ? empathy : parseInt(empathy as string) || 0,
    understanding: typeof understanding === 'number' ? understanding : parseInt(understanding as string) || 0,
    hmm: typeof hmm === 'number' ? hmm : parseInt(hmm as string) || 0
  };
}

// ユーザーの既存評価を取得（パイプライン化）
async function getUserCurrentRating(
  commentId: string,
  userIp: string
): Promise<'empathy' | 'understanding' | 'hmm' | null> {
  const ratingTypes = ['empathy', 'understanding', 'hmm'] as const;
  
  const pipeline = redis.pipeline();
  ratingTypes.forEach(type => {
    pipeline.sismember(`comment:rated_ips:${commentId}:${type}`, userIp);
  });
  
  const results = await pipeline.exec();
  
  for (let i = 0; i < results.length; i++) {
    if (results[i]) {
      return ratingTypes[i];
    }
  }
  
  return null;
}

// コメント評価の投稿・取り消し（一つの評価タイプのみ許可）
async function toggleCommentRating(
  commentId: string,
  ratingType: 'empathy' | 'understanding' | 'hmm',
  userIp: string
): Promise<{ success: boolean; ratings: CommentRating; action: 'added' | 'removed' | 'changed'; previousRating?: string }> {
  // 現在のユーザーの評価を確認
  const currentRating = await getUserCurrentRating(commentId, userIp);
  
  if (currentRating === ratingType) {
    // 同じ評価タイプをクリック → 評価を取り消し
    const ratedKey = `comment:rated_ips:${commentId}:${ratingType}`;
    const ratingKey = `comment:ratings:${commentId}:${ratingType}`;
    
    await Promise.all([
      redis.decr(ratingKey),
      redis.srem(ratedKey, userIp)
    ]);
    
    // 評価数が負の値にならないようにチェック
    const currentCount = await redis.get(ratingKey);
    if (currentCount && parseInt(currentCount as string) < 0) {
      await redis.set(ratingKey, 0);
    }
    
    const ratings = await getCommentRatings(commentId);
    return { success: true, ratings, action: 'removed' };
  } else if (currentRating) {
    // 異なる評価タイプをクリック → 既存評価を削除して新しい評価を追加
    const oldRatedKey = `comment:rated_ips:${commentId}:${currentRating}`;
    const oldRatingKey = `comment:ratings:${commentId}:${currentRating}`;
    const newRatedKey = `comment:rated_ips:${commentId}:${ratingType}`;
    const newRatingKey = `comment:ratings:${commentId}:${ratingType}`;
    
    await Promise.all([
      // 古い評価を削除
      redis.decr(oldRatingKey),
      redis.srem(oldRatedKey, userIp),
      // 新しい評価を追加
      redis.incr(newRatingKey),
      redis.sadd(newRatedKey, userIp)
    ]);
    
    // 評価数が負の値にならないようにチェック
    const oldCount = await redis.get(oldRatingKey);
    if (oldCount && parseInt(oldCount as string) < 0) {
      await redis.set(oldRatingKey, 0);
    }
    
    const ratings = await getCommentRatings(commentId);
    return { success: true, ratings, action: 'changed', previousRating: currentRating };
  } else {
    // 初回評価 → 新しい評価を追加
    const ratedKey = `comment:rated_ips:${commentId}:${ratingType}`;
    const ratingKey = `comment:ratings:${commentId}:${ratingType}`;
    
    await Promise.all([
      redis.incr(ratingKey),
      redis.sadd(ratedKey, userIp)
    ]);
    
    const ratings = await getCommentRatings(commentId);
    return { success: true, ratings, action: 'added' };
  }
}

// ユーザーIPを取得する関数
function getUserIP(req: VercelRequest): string {
  const forwarded = req.headers['x-forwarded-for'];
  const ip = forwarded ? (Array.isArray(forwarded) ? forwarded[0] : forwarded.split(',')[0]) : req.connection?.remoteAddress || 'unknown';
  return ip;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { commentId, ratingType } = req.body;
    
    // バリデーション
    if (!commentId || !ratingType) {
      return res.status(400).json({ error: 'commentId and ratingType are required' });
    }
    
    if (!['empathy', 'understanding', 'hmm'].includes(ratingType)) {
      return res.status(400).json({ error: 'Invalid rating type' });
    }
    
    const userIp = getUserIP(req);
    const result = await toggleCommentRating(commentId, ratingType, userIp);
    
    let message = '';
    switch (result.action) {
      case 'added':
        message = '評価を追加しました';
        break;
      case 'removed':
        message = '評価を取り消しました';
        break;
      case 'changed':
        message = `評価を${result.previousRating}から${ratingType}に変更しました`;
        break;
    }
    
    return res.status(200).json({
      success: result.success,
      ratings: result.ratings,
      action: result.action,
      previousRating: result.previousRating,
      message
    });
    
  } catch (error) {
    console.error('Comment rating error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}