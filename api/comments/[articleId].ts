import { VercelRequest, VercelResponse } from '@vercel/node';
import { redis } from '../../src/lib/redis.js';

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
  ratings?: {
    empathy: number;
    understanding: number;
    hmm: number;
  };
}

// コメント評価の取得
async function getCommentRatings(commentId: string): Promise<{ empathy: number; understanding: number; hmm: number; }> {
  try {
    const [empathy, understanding, hmm] = await Promise.all([
      redis.get(`comment:ratings:${commentId}:empathy`) || 0,
      redis.get(`comment:ratings:${commentId}:understanding`) || 0,
      redis.get(`comment:ratings:${commentId}:hmm`) || 0
    ]);
    
    return {
      empathy: typeof empathy === 'number' ? empathy : parseInt(empathy as string) || 0,
      understanding: typeof understanding === 'number' ? understanding : parseInt(understanding as string) || 0,
      hmm: typeof hmm === 'number' ? hmm : parseInt(hmm as string) || 0
    };
  } catch (error) {
    console.error(`Error fetching ratings for comment ${commentId}:`, error);
    return { empathy: 0, understanding: 0, hmm: 0 };
  }
}

// コメントの取得（ツリー構造）
async function getComments(articleId: string): Promise<Comment[]> {
  try {
    console.log(`Fetching comments for article: ${articleId}`);
    
    const commentIds = await redis.lrange(`article:comments:${articleId}`, 0, -1) as string[];
    console.log(`Found ${commentIds.length} comment IDs:`, commentIds);
    
    const comments: Comment[] = [];
    
    for (const commentId of commentIds) {
      try {
        const commentData = await redis.get(`comment:${commentId}`);
        console.log(`Raw comment data for ${commentId}:`, typeof commentData, commentData);
        
        if (commentData) {
          // データの型をチェックして適切に処理
          let comment: Comment;
          if (typeof commentData === 'string') {
            comment = JSON.parse(commentData) as Comment;
          } else if (typeof commentData === 'object' && commentData !== null) {
            // すでにオブジェクトの場合はそのまま使用
            comment = commentData as Comment;
          } else {
            console.error(`Invalid comment data type for ${commentId}:`, typeof commentData);
            continue;
          }
          
          // 返信コメントはメインコメント一覧から除外
          if (comment.parentId) {
            console.log(`Skipping reply comment ${commentId} with parentId ${comment.parentId}`);
            continue;
          }
          
          // 評価データを取得
          comment.ratings = await getCommentRatings(commentId);
          
          // 返信を取得
          const replyIds = await redis.lrange(`comment:replies:${commentId}`, 0, -1) as string[];
          const replies: Comment[] = [];
          
          for (const replyId of replyIds) {
            try {
              const replyData = await redis.get(`comment:${replyId}`);
              console.log(`Raw reply data for ${replyId}:`, typeof replyData, replyData);
              
              if (replyData) {
                // データの型をチェックして適切に処理
                let reply: Comment;
                if (typeof replyData === 'string') {
                  reply = JSON.parse(replyData) as Comment;
                } else if (typeof replyData === 'object' && replyData !== null) {
                  // すでにオブジェクトの場合はそのまま使用
                  reply = replyData as Comment;
                } else {
                  console.error(`Invalid reply data type for ${replyId}:`, typeof replyData);
                  continue;
                }
                
                // 返信の評価データも取得
                reply.ratings = await getCommentRatings(replyId);
                replies.push(reply);
              }
            } catch (replyError) {
              console.error(`Error fetching reply ${replyId}:`, replyError);
            }
          }
          
          comment.replies = replies.reverse(); // 古い順に表示
          comments.push(comment);
        } else {
          console.warn(`Comment data not found for ID: ${commentId}`);
        }
      } catch (commentError) {
        console.error(`Error processing comment ${commentId}:`, commentError);
      }
    }
    
    console.log(`Successfully processed ${comments.length} comments`);
    return comments.reverse(); // 古い順に表示
    
  } catch (error) {
    console.error('Error in getComments function:', error);
    throw error;
  }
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
    
    console.log('=== Comments API Handler Started ===');
    console.log('Request method:', req.method);
    console.log('Request query:', req.query);
    console.log('ArticleId received:', articleId);
    
    if (!articleId || typeof articleId !== 'string') {
      console.error('Invalid articleId:', articleId, 'Type:', typeof articleId);
      return res.status(400).json({ error: 'articleId is required' });
    }
    
    // Redis接続テスト
    try {
      console.log('Testing Redis connection...');
      await redis.ping();
      console.log('Redis connection successful');
    } catch (redisError) {
      console.error('Redis connection failed:', redisError);
      return res.status(500).json({ error: 'Database connection failed' });
    }
    
    console.log('Calling getComments function...');
    const comments = await getComments(articleId);
    
    console.log('Comments retrieved successfully:', comments.length);
    console.log('=== Comments API Handler Completed ===');
    
    return res.status(200).json({
      success: true,
      comments
    });
    
  } catch (error) {
    console.error('=== Comments API Handler Error ===');
    console.error('Error details:', error);
    console.error('Error message:', error instanceof Error ? error.message : 'Unknown error');
    console.error('Error stack:', error instanceof Error ? error.stack : 'No stack trace');
    
    return res.status(500).json({ 
      error: 'Internal server error',
      details: process.env.NODE_ENV === 'development' ? error instanceof Error ? error.message : 'Unknown error' : undefined
    });
  }
}