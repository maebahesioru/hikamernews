import { VercelRequest, VercelResponse } from '@vercel/node';
import { redis } from '../../../src/lib/redis.js';

// ユーザーIPを取得する関数
function getUserIP(req: VercelRequest): string {
  const forwarded = req.headers['x-forwarded-for'];
  const ip = forwarded ? (Array.isArray(forwarded) ? forwarded[0] : forwarded.split(',')[0]) : req.connection?.remoteAddress || 'unknown';
  return ip;
}

// ユーザーの評価状態を取得（パイプライン化）
async function getUserRatings(articleId: string, userIp: string): Promise<string[]> {
  const ratingTypes = ['learning', 'understandable', 'newPerspective'] as const;
  const pipeline = redis.pipeline();
  
  ratingTypes.forEach(type => {
    pipeline.sismember(`article:rated_ips:${articleId}:${type}`, userIp);
  });
  
  const results = await pipeline.exec();
  const userRatings: string[] = [];
  
  results.forEach((isRated, index) => {
    if (isRated) {
      userRatings.push(ratingTypes[index]);
    }
  });
  
  return userRatings;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // CORS設定
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  
  if (req.method !== 'GET') {
    res.setHeader('Allow', ['GET']);
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { articleId } = req.query;
    
    if (!articleId || typeof articleId !== 'string') {
      return res.status(400).json({ error: 'articleId is required' });
    }
    
    const userIp = getUserIP(req);
    const userRatings = await getUserRatings(articleId, userIp);
    
    return res.status(200).json({
      success: true,
      userRatings
    });
    
  } catch (error) {
    console.error('User ratings fetch error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}