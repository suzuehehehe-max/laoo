import daiCuongBenhLao from './dai-cuong-benh-lao.json';
import laoSoNhiem from './lao-so-nhiem.json';
import laoPhoiChung from './lao-phoi-chung.json';
import dieuTriLao from './dieu-tri-lao.json';

/**
 * Registry of all medical quiz datasets in the application.
 * To add a new quiz extracted from raw_pdfs/, import its JSON file above
 * and append it to QUIZ_SETS below — it will automatically appear in the
 * Subject -> Lesson menu grouped by `category`.
 */
export const QUIZ_SETS = [
  daiCuongBenhLao,
  laoSoNhiem,
  laoPhoiChung,
  dieuTriLao,
];

/**
 * Lookup a quiz set by its unique id.
 * @param {string} id
 */
export function getQuizById(id) {
  return QUIZ_SETS.find((quiz) => quiz.id === id) || QUIZ_SETS[0] || null;
}

/**
 * Group registered quizzes by subject (`category`) preserving insertion order.
 * @returns {Array<{ category: string, lessons: Array }>}
 */
export function getQuizzesByCategory() {
  const groups = new Map();
  for (const quiz of QUIZ_SETS) {
    const cat = quiz.category || 'Chung';
    if (!groups.has(cat)) {
      groups.set(cat, []);
    }
    groups.get(cat).push(quiz);
  }
  return Array.from(groups.entries()).map(([category, lessons]) => ({
    category,
    lessons,
  }));
}

export default QUIZ_SETS;
