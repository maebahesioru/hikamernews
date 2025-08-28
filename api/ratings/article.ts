import { VercelRequest, VercelResponse } from '@vercel/node';
import { redis } from '../../src/lib/redis.js';

// データ型定義
interface ArticleRating {
  learning: number;
  understandable: number;
  newPerspective: number;
}

// 記事評価の取得（パイプライン化）
async function getArticleRatings(articleId: string): Promise<ArticleRating> {
  const pipeline = redis.pipeline();
  pipeline.get(`article:ratings:${articleId}:learning`);
  pipeline.get(`article:ratings:${articleId}:understandable`);
  pipeline.get(`article:ratings:${articleId}:newPerspective`);
  
  const [learning, understandable, newPerspective] = await pipeline.exec();
  
  return {
    learning: typeof learning === 'number' ? learning : parseInt(learning as string) || 0,
    understandable: typeof understandable === 'number' ? understandable : parseInt(understandable as string) || 0,
    newPerspective: typeof newPerspective === 'number' ? newPerspective : parseInt(newPerspective as string) || 0
  };
}

// 記事評価の投稿
async function handleArticleRating(
  articleId: string,
  ratingType: 'learning' | 'understandable' | 'newPerspective',
  userIp: string
): Promise<{ success: boolean; ratings: ArticleRating; action: 'added' | 'removed' }> {
  const ratedKey = `article:rated_ips:${articleId}:${ratingType}`;
  
  // 既に評価済みかチェック
  const alreadyRated = await redis.sismember(ratedKey, userIp);
  
  if (alreadyRated) {
    // 評価を削除（解除）
    await Promise.all([
      redis.decr(`article:ratings:${articleId}:${ratingType}`),
      redis.srem(ratedKey, userIp)
    ]);
    
    const ratings = await getArticleRatings(articleId);
    return { success: true, ratings, action: 'removed' };
  } else {
    // 他の評価を削除（複数選択防止）
    await removeAllUserRatings(articleId, userIp);
    
    // 新しい評価を追加
    await Promise.all([
      redis.incr(`article:ratings:${articleId}:${ratingType}`),
      redis.sadd(ratedKey, userIp)
    ]);
    
    const ratings = await getArticleRatings(articleId);
    return { success: true, ratings, action: 'added' };
  }
}

// ユーザーの既存評価をすべて削除する関数（パイプライン化）
async function removeAllUserRatings(
  articleId: string,
  userIp: string
): Promise<void> {
  const ratingTypes = ['learning', 'understandable', 'newPerspective'] as const;
  
  // まず既存評価をチェック
  const checkPipeline = redis.pipeline();
  ratingTypes.forEach(ratingType => {
    checkPipeline.sismember(`article:rated_ips:${articleId}:${ratingType}`, userIp);
  });
  
  const ratedResults = await checkPipeline.exec();
  
  // 評価済みのものがあれば削除
  const deletePipeline = redis.pipeline();
  let hasOperations = false;
  
  ratingTypes.forEach((ratingType, index) => {
    if (ratedResults[index]) {
      deletePipeline.decr(`article:ratings:${articleId}:${ratingType}`);
      deletePipeline.srem(`article:rated_ips:${articleId}:${ratingType}`, userIp);
      hasOperations = true;
    }
  });
  
  if (hasOperations) {
    await deletePipeline.exec();
  }
}

// ユーザーIPを取得する関数
function getUserIP(req: VercelRequest): string {
  const forwarded = req.headers['x-forwarded-for'];
  const ip = forwarded ? (Array.isArray(forwarded) ? forwarded[0] : forwarded.split(',')[0]) : req.connection?.remoteAddress || 'unknown';
  return ip;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // CORS設定
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { articleId, ratingType } = req.body;
    
    // バリデーション
    if (!articleId || !ratingType) {
      return res.status(400).json({ error: 'articleId and ratingType are required' });
    }
    
    if (!['learning', 'understandable', 'newPerspective'].includes(ratingType)) {
      return res.status(400).json({ error: 'Invalid rating type' });
    }
    
    const userIp = getUserIP(req);
    
    // 指定された評価を追加または削除
    const result = await handleArticleRating(articleId, ratingType, userIp);
    
    return res.status(200).json({
      success: result.success,
      ratings: result.ratings,
      action: result.action,
      message: result.action === 'added' ? '評価を追加しました' : '評価を解除しました'
    });
    
  } catch (error) {
    console.error('Article rating error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}