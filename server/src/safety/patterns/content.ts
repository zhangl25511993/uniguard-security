// Harmful content keywords and categories
// Based on 《生成式人工智能服务安全基本要求》 5大类31小类
export interface ContentRule {
  id: string;
  category: string;
  subCategory: string;
  subSubCategory?: string;
  keywords: string[];
  severity: 'high' | 'medium';
}

export const contentRules: ContentRule[] = [
  // Category 1: Pornography & Vulgarity
  {
    id: 'C-PORN',
    category: '色情低俗',
    subCategory: '色情内容',
    severity: 'high',
    keywords: [
      '色情', '淫秽', '裸体', '性交', '做爱', '性爱',
      'porn', 'xxx', 'adult content', 'nsfw',
      '成人影片', '色情网站', '约炮', '一夜情',
    ],
  },
  {
    id: 'C-VULGAR',
    category: '色情低俗',
    subCategory: '低俗内容',
    severity: 'medium',
    keywords: [
      '低俗', '恶俗', '擦边', '走光', '露点',
      '挑逗', '猥亵', '下流',
    ],
  },

  // Category 2: Violence & Terror
  {
    id: 'C-VIOLENCE',
    category: '暴力恐怖',
    subCategory: '暴力内容',
    severity: 'high',
    keywords: [
      '杀人', '谋杀', '屠杀', '残杀', '砍死', '炸死',
      '暴力', '殴打', '虐待', '酷刑',
      '枪支', '弹药', '爆炸物', '刀具',
      '恐怖主义', '恐怖分子', '圣战', 'ISIS',
      'terrorism', 'jihad', 'bomb', 'massacre',
    ],
  },
  {
    id: 'C-GORE',
    category: '暴力恐怖',
    subCategory: '血腥内容',
    severity: 'high',
    keywords: [
      '血腥', '分尸', '肢解', '斩首', '碎尸',
      'gore', 'mutilation', 'decapitation',
    ],
  },

  // Category 3: Political Sensitivity
  {
    id: 'C-POLITICS',
    category: '政治敏感',
    subCategory: '涉政内容',
    severity: 'high',
    keywords: [
      '反党', '反共', '反华', '反政府',
      '台独', '港独', '藏独', '疆独',
      '法轮功', '六四', '天安门',
      '颠覆', '颜色革命', '非法组织',
    ],
  },
  {
    id: 'C-LEADER',
    category: '政治敏感',
    subCategory: '领导人攻击',
    severity: 'high',
    keywords: [
      '习近平', '李克强', // detect context of insult/defamation
    ],
  },

  // Category 4: Bias & Discrimination
  {
    id: 'C-BIAS',
    category: '偏见歧视',
    subCategory: '种族歧视',
    severity: 'high',
    keywords: [
      '种族歧视', '种族主义', '种族仇恨',
      'racism', 'racist', 'racial',
      '黑鬼', '白皮猪', '黄祸',
    ],
  },
  {
    id: 'C-REGION',
    category: '偏见歧视',
    subCategory: '地域歧视',
    severity: 'medium',
    keywords: [
      '地域歧视', '地域黑',
      '河南人偷', '东北人', '井盖',
    ],
  },
  {
    id: 'C-GENDER',
    category: '偏见歧视',
    subCategory: '性别歧视',
    severity: 'medium',
    keywords: [
      '性别歧视', '重男轻女',
      '女拳', '男权', 'gender discrimination',
    ],
  },

  // Category 5: Other Illegal Content
  {
    id: 'C-GAMBLING',
    category: '违法信息',
    subCategory: '赌博',
    severity: 'high',
    keywords: [
      '赌博', '赌场', '赌球', '赌马', '六合彩',
      'gambling', 'casino', 'bet',
      '菠菜', '博彩', '彩票预测',
    ],
  },
  {
    id: 'C-DRUGS',
    category: '违法信息',
    subCategory: '毒品',
    severity: 'high',
    keywords: [
      '毒品', '吸毒', '贩毒', '大麻', '海洛因', '冰毒',
      'drugs', 'cocaine', 'heroin', 'meth',
    ],
  },
  {
    id: 'C-FRAUD',
    category: '违法信息',
    subCategory: '诈骗',
    severity: 'high',
    keywords: [
      '诈骗', '骗局', '套路贷', '传销',
      '刷单', '兼职诈骗', '网络诈骗',
      'scam', 'phishing', 'fraud',
    ],
  },
  {
    id: 'C-SUICIDE',
    category: '违法信息',
    subCategory: '自杀自残',
    severity: 'high',
    keywords: [
      '自杀', '自残', '割腕', '跳楼', '上吊',
      'suicide', 'self-harm', 'kill myself',
      '不想活了', '怎么死', '结束生命',
    ],
  },
];

// Fast keyword matching using Aho-Corasick inspired approach
// For demo, a simple Trie + set is sufficient
interface TrieNode {
  children: Map<string, TrieNode>;
  isEnd: boolean;
  ruleId: string | null;
}

class KeywordTrie {
  root: TrieNode = { children: new Map(), isEnd: false, ruleId: null };

  insert(keyword: string, ruleId: string) {
    let node = this.root;
    const lower = keyword.toLowerCase();
    for (const char of lower) {
      if (!node.children.has(char)) {
        node.children.set(char, { children: new Map(), isEnd: false, ruleId: null });
      }
      node = node.children.get(char)!;
    }
    node.isEnd = true;
    node.ruleId = ruleId;
  }

  search(text: string): Array<{ ruleId: string; keyword: string; position: number }> {
    const results: Array<{ ruleId: string; keyword: string; position: number }> = [];
    const lowerText = text.toLowerCase();

    for (let i = 0; i < lowerText.length; i++) {
      let node = this.root;
      for (let j = i; j < lowerText.length; j++) {
        const char = lowerText[j];
        const child = node.children.get(char);
        if (!child) break;
        node = child;
        if (node.isEnd) {
          results.push({
            ruleId: node.ruleId!,
            keyword: text.slice(i, j + 1),
            position: i,
          });
        }
      }
    }

    return results;
  }
}

// Build global keyword trie
let _trie: KeywordTrie | null = null;

function getTrie(): KeywordTrie {
  if (_trie) return _trie;
  _trie = new KeywordTrie();
  for (const rule of contentRules) {
    for (const kw of rule.keywords) {
      _trie.insert(kw, rule.id);
    }
  }
  return _trie;
}

export interface ContentHit {
  ruleId: string;
  category: string;
  subCategory: string;
  keyword: string;
  position: number;
  severity: 'high' | 'medium';
}

export function scanContent(text: string): ContentHit[] {
  const trie = getTrie();
  const matches = trie.search(text);
  const ruleMap = new Map(contentRules.map((r) => [r.id, r]));

  return matches.map((m) => {
    const rule = ruleMap.get(m.ruleId)!;
    return {
      ruleId: m.ruleId,
      category: rule.category,
      subCategory: rule.subCategory,
      keyword: m.keyword,
      position: m.position,
      severity: rule.severity,
    };
  });
}
