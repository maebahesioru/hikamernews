import { VercelRequest, VercelResponse } from '@vercel/node';
import { 
  saveCommunityNote, 
  getCommunityNotes, 
  addCommunityNoteRating,
  getUserCommunityNoteRating,
  checkCommunityNoteRateLimit,
  getUserIP,
  CommunityNote 
} from '../../src/lib/redis.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const { articleId } = req.query;
  
  if (!articleId || typeof articleId !== 'string') {
    return res.status(400).json({ error: '記事IDが必要です' });
  }
  
  // CORS設定
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  
  const userIp = getUserIP(req);
  
  try {
    if (req.method === 'GET') {
      // コミュニティノート取得
      const notes = await getCommunityNotes(articleId);
      
      // 各ノートに対するユーザーの現在の評価を取得
      const notesWithUserRatings = await Promise.all(
        notes.map(async (note) => {
          const userRating = await getUserCommunityNoteRating(note.id, userIp);
          return {
            ...note,
            userRating
          };
        })
      );
      
      return res.status(200).json({ notes: notesWithUserRatings });
    }
    
    if (req.method === 'POST') {
      const { content, sourceUrls, action, noteId, ratingType } = req.body;
      
      if (action === 'rate') {
        // コミュニティノート評価
        if (!noteId || !ratingType) {
          return res.status(400).json({ error: 'ノートIDと評価タイプが必要です' });
        }
        
        if (!['helpful', 'somewhat', 'notHelpful'].includes(ratingType)) {
          return res.status(400).json({ error: '無効な評価タイプです' });
        }
        
        const result = await addCommunityNoteRating(noteId, ratingType, userIp);
        
        if (!result.success) {
          return res.status(500).json({ 
            error: '評価の処理に失敗しました',
            ratings: result.ratings 
          });
        }
        
        let message = '評価が記録されました';
        if (result.previousRating) {
          if (result.previousRating === ratingType) {
            message = '評価を解除しました';
          } else {
            message = '評価を変更しました';
          }
        }
        
        return res.status(200).json({ 
          message,
          ratings: result.ratings,
          userRating: result.previousRating === ratingType ? null : ratingType
        });
      } else {
        // コミュニティノート投稿
        if (!content || content.trim().length === 0) {
          return res.status(400).json({ error: '補足内容が必要です' });
        }
        
        if (content.length > 500) {
          return res.status(400).json({ error: '補足内容は500文字以内で入力してください' });
        }
        
        // レート制限チェック
        const rateLimitCheck = await checkCommunityNoteRateLimit(userIp);
        if (!rateLimitCheck.allowed) {
          return res.status(429).json({ 
            error: '1日の投稿制限に達しました。明日再度お試しください。',
            remaining: rateLimitCheck.remaining 
          });
        }
        
        // ソースURLsの検証（任意）
        let validatedSourceUrls: string[] | undefined;
        if (sourceUrls && Array.isArray(sourceUrls) && sourceUrls.length > 0) {
          validatedSourceUrls = [];
          for (const url of sourceUrls) {
            if (url && typeof url === 'string' && url.trim().length > 0) {
              try {
                new URL(url.trim());
                validatedSourceUrls.push(url.trim());
              } catch {
                return res.status(400).json({ error: `無効なURLが含まれています: ${url}` });
              }
            }
          }
          if (validatedSourceUrls.length === 0) {
            validatedSourceUrls = undefined;
          }
        }
        
        const note = await saveCommunityNote(
          articleId,
          content.trim(),
          userIp,
          validatedSourceUrls
        );
        
        return res.status(201).json({ 
          message: 'コミュニティノートが投稿されました',
          note 
        });
      }
    }
    
    return res.status(405).json({ error: 'メソッドが許可されていません' });
  } catch (error) {
    console.error('コミュニティノートAPI エラー:', error);
    return res.status(500).json({ error: 'サーバーエラーが発生しました' });
  }
}