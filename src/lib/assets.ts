import heroCommunityImg from '../assets/images/hero_orera_community_1797338954566.jpg';
import newsLeadershipImg from '../assets/images/news_leadership_forum_1797338957356.jpg';
import projectEducationImg from '../assets/images/project_education_girls_1797338954458.jpg';
import projectProtectionImg from '../assets/images/project_protection_support_1797338956726.jpg';

const BUNDLED_ASSETS: Record<string, string> = {
  'src/assets/images/hero_orera_community_1797338954566.jpg': heroCommunityImg,
  'src/assets/images/news_leadership_forum_1797338957356.jpg': newsLeadershipImg,
  'src/assets/images/project_education_girls_1797338954458.jpg': projectEducationImg,
  'src/assets/images/project_protection_support_1797338956726.jpg': projectProtectionImg,
};

export function resolveAssetUrl(path: string | null | undefined): string {
  if (!path) return '';
  if (/^(https?:|data:|blob:)/i.test(path)) {
    return path;
  }
  const cleanPath = path.replace(/^\/+/, '');
  if (BUNDLED_ASSETS[cleanPath]) {
    return BUNDLED_ASSETS[cleanPath];
  }
  const base = import.meta.env.BASE_URL || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return `${normalizedBase}${cleanPath}`;
}

