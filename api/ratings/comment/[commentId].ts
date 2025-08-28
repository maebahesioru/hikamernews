import { VercelRequest, VercelResponse } from '@vercel/node';
import { redis } from '../../../src/lib/redis.js';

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
    const { commentId } = req.query;
    
    if (!commentId || typeof commentId !== 'string') {
      return res.status(400).json({ error: 'commentId is required' });
    }
    
    const ratings = await getCommentRatings(commentId);
    
    return res.status(200).json({
      success: true,
      ratings
    });
    
  } catch (error) {
    console.error('Comment ratings fetch error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}