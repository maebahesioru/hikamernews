import { Redis } from '@upstash/redis';
import { v4 as uuidv4 } from 'uuid';

// Upstash Redis接続設定（シングルトンパターン）
class RedisConnection {
  private static instance: Redis | null = null;
  
  public static getInstance(): Redis {
    if (!RedisConnection.instance) {
      RedisConnection.instance = new Redis({
        url: 'https://poetic-kite-21746.upstash.io',
        token: 'AVTyAAIjcDFmOGIzZjRhYTM1Nzg0ODJhYjZmMWRiYzIzZTViOGY4M3AxMA',
      });
    }
    return RedisConnection.instance;
  }
}

export const redis = RedisConnection.getInstance();

// 接続を確立する関数（Upstash Redisでは不要だが互換性のため残す）
export async function ensureRedisConnection() {
  // Upstash RedisはREST APIベースなので接続確立は不要
  console.log('Using Upstash Redis (REST API)');
}

// データ型定義
export interface Comment {
  id: string;
  articleId: string;
  parentId: string | null;
  name: string;
  content: string;
  userIp: string;
  createdAt: string;
  replies?: Comment[];
}

export interface ArticleRating {
  learning: number;
  understandable: number;
  newPerspective: number;
}

export interface CommentRating {
  empathy: number;
  understand: number;
  hmm: number;
}

export interface CommunityNote {
  id: string;
  articleId: string;
  content: string;
  sourceUrls?: string[];
  userIp: string;
  createdAt: string;
  ratings?: {
    helpful: number;
    somewhat: number;
    notHelpful: number;
  };
  [key: string]: unknown;
}

export interface CommunityNoteRating {
  helpful: number;
  somewhat: number;
  notHelpful: number;
}

// レート制限チェック
export async function checkRateLimit(userIp: string): Promise<{ allowed: boolean; remaining: number }> {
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
export async function incrementRateLimit(userIp: string): Promise<void> {
  const key = `rate_limit:${userIp}:daily_count`;
  await redis.incr(key);
}

// 記事評価の取得
export async function getArticleRatings(articleId: string): Promise<ArticleRating> {
  await ensureRedisConnection();
  const [learning, understandable, newPerspective] = await Promise.all([
    redis.get(`article:ratings:${articleId}:learning`) || 0,
    redis.get(`article:ratings:${articleId}:understandable`) || 0,
    redis.get(`article:ratings:${articleId}:newPerspective`) || 0
  ]);
  
  return {
    learning: typeof learning === 'number' ? learning : parseInt(learning as string) || 0,
    understandable: typeof understandable === 'number' ? understandable : parseInt(understandable as string) || 0,
    newPerspective: typeof newPerspective === 'number' ? newPerspective : parseInt(newPerspective as string) || 0
  };
}

// 記事評価の投稿
export async function addArticleRating(
  articleId: string,
  ratingType: 'learning' | 'understandable' | 'newPerspective',
  userIp: string
): Promise<{ success: boolean; ratings: ArticleRating }> {
  const ratedKey = `article:rated_ips:${articleId}:${ratingType}`;
  
  // 既に評価済みかチェック
  const alreadyRated = await redis.sismember(ratedKey, userIp);
  if (alreadyRated) {
    const ratings = await getArticleRatings(articleId);
    return { success: false, ratings };
  }
  
  // 評価を追加
  await Promise.all([
    redis.incr(`article:ratings:${articleId}:${ratingType}`),
    redis.sadd(ratedKey, userIp)
  ]);
  
  const ratings = await getArticleRatings(articleId);
  return { success: true, ratings };
}

// コメントの保存
export async function saveComment(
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

// コメントの取得（ツリー構造）
export async function getComments(articleId: string): Promise<Comment[]> {
  await ensureRedisConnection();
  const commentIds = await redis.lrange(`article:comments:${articleId}`, 0, -1) as string[];
  const comments: Comment[] = [];
  
  for (const commentId of commentIds) {
    const commentData = await redis.get(`comment:${commentId}`);
    if (commentData) {
      const comment = JSON.parse(commentData as string) as Comment;
      
      // 返信を取得
      const replyIds = await redis.lrange(`comment:replies:${commentId}`, 0, -1) as string[];
      const replies: Comment[] = [];
      
      for (const replyId of replyIds) {
        const replyData = await redis.get(`comment:${replyId}`);
        if (replyData) {
          replies.push(JSON.parse(replyData as string) as Comment);
        }
      }
      
      comment.replies = replies.reverse(); // 古い順に表示
      comments.push(comment);
    }
  }
  
  return comments.reverse(); // 古い順に表示
}

// コメント評価の取得
export async function getCommentRatings(commentId: string): Promise<CommentRating> {
  const [empathy, understand, hmm] = await Promise.all([
    redis.get(`comment:ratings:${commentId}:empathy`) || 0,
    redis.get(`comment:ratings:${commentId}:understand`) || 0,
    redis.get(`comment:ratings:${commentId}:hmm`) || 0
  ]);
  
  return {
    empathy: typeof empathy === 'number' ? empathy : parseInt(empathy as string) || 0,
    understand: typeof understand === 'number' ? understand : parseInt(understand as string) || 0,
    hmm: typeof hmm === 'number' ? hmm : parseInt(hmm as string) || 0
  };
}

// コメント評価の投稿
export async function addCommentRating(
  commentId: string,
  ratingType: 'empathy' | 'understand' | 'hmm',
  userIp: string
): Promise<{ success: boolean; ratings: CommentRating }> {
  const ratedKey = `comment:rated_ips:${commentId}:${ratingType}`;
  
  // 既に評価済みかチェック
  const alreadyRated = await redis.sismember(ratedKey, userIp);
  if (alreadyRated) {
    const ratings = await getCommentRatings(commentId);
    return { success: false, ratings };
  }
  
  // 評価を追加
  await Promise.all([
    redis.incr(`comment:ratings:${commentId}:${ratingType}`),
    redis.sadd(ratedKey, userIp)
  ]);
  
  const ratings = await getCommentRatings(commentId);
  return { success: true, ratings };
}

// ユーザーIPを取得するヘルパー関数
export function getUserIP(request: any): string {
  const forwarded = request.headers['x-forwarded-for'];
  const realIP = request.headers['x-real-ip'];
  
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  
  if (realIP) {
    return realIP;
  }
  
  return '127.0.0.1'; // fallback
}

// 文字数カウント（全角・半角対応）
export function countCharacters(text: string): { fullWidth: number; halfWidth: number; total: number } {
  let fullWidth = 0;
  let halfWidth = 0;
  
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char.match(/[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FAF\u3400-\u4DBF]/)) {
      fullWidth++;
    } else {
      halfWidth++;
    }
  }
  
  return {
    fullWidth,
    halfWidth,
    total: fullWidth + halfWidth
  };
}

// 文字数制限チェック関数（全角文字を2文字、半角文字を1文字として計算）
export function isWithinCharacterLimit(text: string): boolean {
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

// コミュニティノート関連の関数
export async function checkCommunityNoteRateLimit(userIp: string): Promise<{ allowed: boolean; remaining: number }> {
  const key = `community_note_rate_limit:${userIp}`;
  const today = new Date().toISOString().split('T')[0];
  const dailyKey = `${key}:${today}`;
  
  try {
    const currentCount = await redis.get(dailyKey) || 0;
    const limit = 20; // 1日20投稿まで
    const remaining = Math.max(0, limit - Number(currentCount));
    
    return {
      allowed: Number(currentCount) < limit,
      remaining
    };
  } catch (error) {
    console.error('コミュニティノートレート制限チェックエラー:', error);
    return { allowed: false, remaining: 0 };
  }
}

export async function incrementCommunityNoteRateLimit(userIp: string): Promise<void> {
  const key = `community_note_rate_limit:${userIp}`;
  const today = new Date().toISOString().split('T')[0];
  const dailyKey = `${key}:${today}`;
  
  try {
    await redis.incr(dailyKey);
    await redis.expire(dailyKey, 86400); // 24時間で期限切れ
  } catch (error) {
    console.error('コミュニティノートレート制限増加エラー:', error);
  }
}

export async function saveCommunityNote(
  articleId: string,
  content: string,
  userIp: string,
  sourceUrls?: string[]
): Promise<CommunityNote> {
  const noteId = uuidv4();
  const note: CommunityNote = {
    id: noteId,
    articleId,
    content,
    sourceUrls: sourceUrls && sourceUrls.length > 0 ? sourceUrls : undefined,
    userIp,
    createdAt: new Date().toISOString()
  };
  
  try {
    // コミュニティノートを保存
    await redis.hset(`community_note:${noteId}`, note);
    
    // 記事のコミュニティノートリストに追加
    await redis.lpush(`article:${articleId}:community_notes`, noteId);
    
    // レート制限を増加
    await incrementCommunityNoteRateLimit(userIp);
    
    return note;
  } catch (error) {
    console.error('コミュニティノート保存エラー:', error);
    throw new Error('コミュニティノートの保存に失敗しました');
  }
}

export async function getCommunityNotes(articleId: string): Promise<CommunityNote[]> {
  try {
    const noteIds = await redis.lrange(`article:${articleId}:community_notes`, 0, -1);
    
    if (!noteIds || noteIds.length === 0) {
      return [];
    }
    
    const notes: CommunityNote[] = [];
    
    for (const noteId of noteIds) {
      const noteData = await redis.hgetall(`community_note:${noteId}`);
      if (noteData && Object.keys(noteData).length > 0) {
        const ratings = await getCommunityNoteRatings(noteId);
        notes.push({
          ...(noteData as unknown as CommunityNote),
          ratings
        });
      }
    }
    
    return notes;
  } catch (error) {
    console.error('コミュニティノート取得エラー:', error);
    return [];
  }
}

export async function getCommunityNoteRatings(noteId: string): Promise<CommunityNoteRating> {
  try {
    const [helpful, somewhat, notHelpful] = await Promise.all([
      redis.get(`community_note:ratings:${noteId}:helpful`) || 0,
      redis.get(`community_note:ratings:${noteId}:somewhat`) || 0,
      redis.get(`community_note:ratings:${noteId}:notHelpful`) || 0
    ]);
    
    return {
      helpful: Number(helpful),
      somewhat: Number(somewhat),
      notHelpful: Number(notHelpful)
    };
  } catch (error) {
    console.error('コミュニティノート評価取得エラー:', error);
    return { helpful: 0, somewhat: 0, notHelpful: 0 };
  }
}

export async function addCommunityNoteRating(
  noteId: string,
  ratingType: 'helpful' | 'somewhat' | 'notHelpful',
  userIp: string
): Promise<{ success: boolean; ratings: CommunityNoteRating; previousRating?: string }> {
  const ratingKey = `community_note:rating:${noteId}:${userIp}`;
  
  try {
    // 既存の評価をチェック
    const existingRating = await redis.get(ratingKey);
    
    if (existingRating) {
      // 同じ評価の場合は解除
      if (existingRating === ratingType) {
        await redis.del(ratingKey);
        await redis.decr(`community_note:ratings:${noteId}:${ratingType}`);
        const ratings = await getCommunityNoteRatings(noteId);
        return { success: true, ratings, previousRating: existingRating as string };
      } else {
        // 異なる評価の場合は変更
        await redis.decr(`community_note:ratings:${noteId}:${existingRating}`);
        await redis.set(ratingKey, ratingType, { ex: 86400 * 30 });
        await redis.incr(`community_note:ratings:${noteId}:${ratingType}`);
        const ratings = await getCommunityNoteRatings(noteId);
        return { success: true, ratings, previousRating: existingRating as string };
      }
    } else {
      // 新規評価
      await redis.set(ratingKey, ratingType, { ex: 86400 * 30 });
      await redis.incr(`community_note:ratings:${noteId}:${ratingType}`);
      const ratings = await getCommunityNoteRatings(noteId);
      return { success: true, ratings };
    }
  } catch (error) {
    console.error('コミュニティノート評価エラー:', error);
    const ratings = await getCommunityNoteRatings(noteId);
    return { success: false, ratings };
  }
}

// ユーザーの現在の評価を取得する関数を追加
export async function getUserCommunityNoteRating(
  noteId: string,
  userIp: string
): Promise<string | null> {
  const ratingKey = `community_note:rating:${noteId}:${userIp}`;
  try {
    const rating = await redis.get(ratingKey);
    return rating as string | null;
  } catch (error) {
    console.error('ユーザー評価取得エラー:', error);
    return null;
  }
}