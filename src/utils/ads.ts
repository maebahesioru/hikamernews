// 広告データの型定義
export interface Ad {
  id: number;
  title: string;
  description: string;
  url: string;
  image: string;
  active: boolean;
  type: 'placeholder' | 'banner' | 'text' | 'ad';
}

export interface AdSettings {
  contact_url: string;
  contact_text: string;
  max_ads: number;
}

export interface AdData {
  ads: Ad[];
  settings: AdSettings;
}

// YAMLファイルからfront matterを解析する関数
function parseYaml(yamlContent: string): AdData {
  const lines = yamlContent.split('\n');
  const result: AdData = {
    ads: [],
    settings: {
      contact_url: '',
      contact_text: '',
      max_ads: 3
    }
  };

  let currentSection = '';
  let currentAd: Partial<Ad> = {};
  let inAdsArray = false;
  let inSettingsSection = false;

  for (const line of lines) {
    const trimmedLine = line.trim();
    
    // コメント行をスキップ
    if (trimmedLine.startsWith('#') || trimmedLine === '') {
      continue;
    }

    // セクションの開始を検出
    if (trimmedLine === 'ads:') {
      inAdsArray = true;
      inSettingsSection = false;
      continue;
    }
    
    if (trimmedLine === 'settings:') {
      inSettingsSection = true;
      inAdsArray = false;
      continue;
    }

    if (inAdsArray) {
      // 新しい広告アイテムの開始
      if (trimmedLine.startsWith('- id:')) {
        // 前の広告を保存
        if (currentAd.id !== undefined) {
          result.ads.push(currentAd as Ad);
        }
        currentAd = {};
        const idMatch = trimmedLine.match(/- id:\s*(\d+)/);
        if (idMatch) {
          currentAd.id = parseInt(idMatch[1]);
        }
      } else if (trimmedLine.includes(':')) {
        const [key, ...valueParts] = trimmedLine.split(':');
        const value = valueParts.join(':').trim().replace(/"/g, '');
        const cleanKey = key.trim();
        
        switch (cleanKey) {
          case 'title':
            currentAd.title = value;
            break;
          case 'description':
            currentAd.description = value;
            break;
          case 'url':
            currentAd.url = value;
            break;
          case 'image':
            currentAd.image = value;
            break;
          case 'active':
            currentAd.active = value === 'true';
            break;
          case 'type':
            currentAd.type = value as Ad['type'];
            break;
        }
      }
    }

    if (inSettingsSection && trimmedLine.includes(':')) {
      const [key, ...valueParts] = trimmedLine.split(':');
      const value = valueParts.join(':').trim().replace(/"/g, '');
      const cleanKey = key.trim();
      
      switch (cleanKey) {
        case 'contact_url':
          result.settings.contact_url = value;
          break;
        case 'contact_text':
          result.settings.contact_text = value;
          break;
        case 'max_ads':
          result.settings.max_ads = parseInt(value);
          break;
      }
    }
  }

  // 最後の広告を保存
  if (currentAd.id !== undefined) {
    result.ads.push(currentAd as Ad);
  }

  return result;
}

// 広告データを読み込む関数
export async function loadAds(): Promise<AdData> {
  try {
    // Viteの import.meta.glob を使用してYAMLファイルを読み込む
    const modules = import.meta.glob('/src/data/ads.yaml', { query: '?raw', import: 'default' });
    const moduleLoader = modules['/src/data/ads.yaml'];
    
    if (!moduleLoader) {
      throw new Error('広告データファイルが見つかりません');
    }
    
    const content = await moduleLoader() as string;
    return parseYaml(content);
  } catch (error) {
    console.error('広告データの読み込みに失敗しました:', error);
    // フォールバック用のデフォルトデータ
    return {
      ads: [
        {
          id: 1,
          title: '広告募集中',
          description: '宣伝枠 #1',
          url: 'https://x.com/hikamersnews',
          image: '',
          active: true,
          type: 'placeholder'
        },
        {
          id: 2,
          title: '広告募集中',
          description: '宣伝枠 #2',
          url: 'https://x.com/hikamersnews',
          image: '',
          active: true,
          type: 'placeholder'
        },
        {
          id: 3,
          title: '広告募集中',
          description: '宣伝枠 #3',
          url: 'https://x.com/hikamersnews',
          image: '',
          active: true,
          type: 'placeholder'
        }
      ],
      settings: {
        contact_url: 'https://x.com/hikamersnews',
        contact_text: '広告掲載のお問い合わせ',
        max_ads: 3
      }
    };
  }
}

// アクティブな広告のみを取得
export function getActiveAds(ads: Ad[]): Ad[] {
  return ads.filter(ad => ad.active);
}