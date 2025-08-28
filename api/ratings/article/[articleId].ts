import { VercelRequest, VercelResponse } from '@vercel/node';
import { redis } from '../../../src/lib/redis.js';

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
    
    const ratings = await getArticleRatings(articleId);
    
    return res.status(200).json({
      success: true,
      ratings
    });
    
  } catch (error) {
    console.error('Article ratings fetch error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}