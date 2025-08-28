import { VercelRequest, VercelResponse } from '@vercel/node';
import { Redis } from '@upstash/redis';
import { v4 as uuidv4 } from 'uuid';

// Upstash Redis接続設定
const redis = new Redis({
  url: 'https://poetic-kite-21746.upstash.io',
  token: 'AVTyAAIjcDFmOGIzZjRhYTM1Nzg0ODJhYjZmMWRiYzIzZTViOGY4M3AxMA',
});

// データ型定義
interface Comment {
  id: string;
  articleId: string;
  parentId: string | null;
  name: string;
  content: string;
  userIp: string;
  createdAt: string;
  replies?: Comment[];
}

// レート制限チェック
async function checkRateLimit(userIp: string): Promise<{ allowed: boolean; remaining: number }> {
  const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
  const key = `rate_limit:${userIp}:daily_count`;
  const resetKey = `rate_limit:${userIp}:last_reset`;
  
  const lastReset = await redis.get(resetKey);
  const currentCount = await redis.get(key) || 0;
  
  // 日付が変わっていればリセット
  if (lastReset !== today) {
    await redis.set(resetKey, today);
    await redis.set(key, 0);
    return { allowed: true, remaining: 19 };
  }
  
  const count = typeof currentCount === 'number' ? currentCount : parseInt(currentCount as string) || 0;
  
  if (count >= 20) {
    return { allowed: false, remaining: 0 };
  }
  
  return { allowed: true, remaining: 19 - count };
}

// レート制限カウンターを増加
async function incrementRateLimit(userIp: string): Promise<void> {
  const key = `rate_limit:${userIp}:daily_count`;
  await redis.incr(key);
}

// 親コメントの階層チェック
async function checkParentCommentDepth(parentId: string): Promise<boolean> {
  try {
    const parentCommentData = await redis.get(`comment:${parentId}`);
    if (!parentCommentData) {
      return false; // 親コメントが存在しない
    }

    // 取得データの型に応じて安全にパース
    let parentComment: Comment;
    if (typeof parentCommentData === 'string') {
      parentComment = JSON.parse(parentCommentData) as Comment;
    } else if (typeof parentCommentData === 'object' && parentCommentData !== null) {
      parentComment = parentCommentData as Comment;
    } else {
      console.error('Unexpected parent comment data type:', typeof parentCommentData);
      return false;
    }

    // 親コメントがすでに返信コメント（parentIdを持つ）の場合は階層制限違反
    return parentComment.parentId === null;
  } catch (error) {
    console.error('Error checking parent comment depth:', error);
    return false;
  }
}

// コメントの保存
async function saveComment(
  articleId: string,
  name: string,
  content: string,
  userIp: string,
  parentId?: string
): Promise<Comment> {
  const commentId = uuidv4();
  const comment: Comment = {
    id: commentId,
    articleId,
    parentId: parentId || null,
    name: name || '名無し_mania',
    content,
    userIp,
    createdAt: new Date().toISOString()
  };
  
  // コメントを保存
  await redis.set(`comment:${commentId}`, JSON.stringify(comment));
  
  // 返信の場合は親コメントの返信一覧にのみ追加
  if (parentId) {
    await redis.lpush(`comment:replies:${parentId}`, commentId);
  } else {
    // トップレベルコメントの場合のみ記事のコメント一覧に追加
    await redis.lpush(`article:comments:${articleId}`, commentId);
  }
  
  return comment;
}

// ユーザーIPを取得する関数
function getUserIP(req: VercelRequest): string {
  const forwarded = req.headers['x-forwarded-for'];
  const ip = forwarded ? (Array.isArray(forwarded) ? forwarded[0] : forwarded.split(',')[0]) : req.connection?.remoteAddress || 'unknown';
  return ip;
}

// 文字数制限チェック関数
function isWithinCharacterLimit(text: string): boolean {
  // 全角文字を2文字、半角文字を1文字として計算
  let count = 0;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    // 全角文字の判定（簡易版）
    if (char.match(/[^\x00-\x7F]/)) {
      count += 2;
    } else {
      count += 1;
    }
  }
  return count <= 280; // 半角280文字（全角140文字）まで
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
    const { articleId, name, content, parentId } = req.body;
    
    console.log('Comment post request:', { articleId, name: name || 'anonymous', contentLength: content?.length, parentId });
    
    // バリデーション
    if (!articleId || !content) {
      console.error('Missing required fields:', { articleId: !!articleId, content: !!content });
      return res.status(400).json({ error: 'articleId and content are required' });
    }
    
    // 文字数制限チェック
    if (!isWithinCharacterLimit(content)) {
      return res.status(400).json({ error: '文字数制限を超えています（全角140文字・半角280文字まで）' });
    }
    
    // 文字のみ許可（基本的な文字チェック）
    if (!/^[\s\S]*$/.test(content.trim())) {
      return res.status(400).json({ error: '不正な文字が含まれています' });
    }
    
    const userIp = getUserIP(req);
    
    // 返信の場合は階層チェック
    if (parentId) {
      const isValidDepth = await checkParentCommentDepth(parentId);
      if (!isValidDepth) {
        return res.status(400).json({ 
          error: '返信に対してさらに返信することはできません。親コメントに直接返信してください。'
        });
      }
    }
    
    // レート制限チェック
    const rateLimit = await checkRateLimit(userIp);
    if (!rateLimit.allowed) {
      return res.status(429).json({ 
        error: '1日の投稿制限（20件）に達しています。明日再度お試しください。',
        remaining: rateLimit.remaining
      });
    }
    
    // コメント保存
    console.log('Saving comment...');
    const comment = await saveComment(
      articleId,
      name?.trim() || '名無し_mania',
      content.trim(),
      userIp,
      parentId
    );
    
    console.log('Comment saved:', comment.id);
    
    // レート制限カウンター増加
    await incrementRateLimit(userIp);
    
    console.log('Comment post successful');
    
    return res.status(200).json({
      success: true,
      comment,
      remaining: rateLimit.remaining - 1
    });
    
  } catch (error) {
    console.error('Comment post error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}