/**
 * Taxonomy Registry for MCQ Pages: Subjects, States, and Exams
 * Provides Dynamic SEO metadata, category types, slug mappings, and Hindi/English support.
 */

import { getApiBaseUrl } from './api.js';
import { stripTitleBrandSuffix } from './seo.js';

export const SUBJECTS_LIST = [
  { name: 'English', hindiName: 'अंग्रेजी (English Grammar & Vocab)', slug: 'english', category: 'subject' },
  { name: 'Hindi', hindiName: 'सामान्य हिन्दी (Hindi Vyakaran)', slug: 'hindi', category: 'subject' },
  { name: 'General Knowledge', hindiName: 'सामान्य ज्ञान (General Knowledge)', slug: 'general-knowledge', category: 'subject' },
  { name: 'Mathematics', hindiName: 'गणित (Mathematics)', slug: 'mathematics', category: 'subject' },
  { name: 'History', hindiName: 'इतिहास (History)', slug: 'history', category: 'subject' },
  { name: 'Geography', hindiName: 'भूगोल (Geography)', slug: 'geography', category: 'subject' },
  { name: 'Science', hindiName: 'सामान्य विज्ञान (Science)', slug: 'science', category: 'subject' },
  { name: 'Reasoning', hindiName: 'तर्कशक्ति (Reasoning)', slug: 'reasoning', category: 'subject' },
  { name: 'Economics', hindiName: 'अर्थशास्त्र (Economics)', slug: 'economics', category: 'subject' },
  { name: 'Accounts', hindiName: 'लेखांकन (Accounts)', slug: 'accounts', category: 'subject' },
  { name: 'Business', hindiName: 'व्यवसाय अध्ययन (Business Studies)', slug: 'business', category: 'subject' },
  { name: 'Computer', hindiName: 'कंप्यूटर ज्ञान (Computer Awareness)', slug: 'computer', category: 'subject' },
  { name: 'Government Scheme', hindiName: 'सरकारी योजनाएं (Government Schemes)', slug: 'government-scheme', category: 'subject' },
  { name: 'Statewise first CM List', hindiName: 'राज्यों के प्रथम मुख्यमंत्री (First CM List)', slug: 'statewise-first-cm-list', category: 'subject' },
  { name: 'Biology', hindiName: 'जीव विज्ञान (Biology)', slug: 'biology', category: 'subject' },
  { name: 'Invention', hindiName: 'प्रमुख आविष्कार व खोज (Inventions & Discoveries)', slug: 'invention', category: 'subject' },
  { name: 'Environment Science', hindiName: 'पर्यावरण अध्ययन (Environment Science)', slug: 'environment-science', category: 'subject' },
  { name: 'Polity', hindiName: 'भारतीय राजव्यवस्था व संविधान (Indian Polity)', slug: 'polity', category: 'subject' },
  { name: 'Sports GK', hindiName: 'खेलकूद सामान्य ज्ञान (Sports GK)', slug: 'sports-gk', category: 'subject' },
  { name: 'JavaScript', hindiName: 'जावास्क्रिप्ट (JavaScript MCQ)', slug: 'javascript', category: 'subject' },
  { name: 'C And C++', hindiName: 'सी एवं सी++ (C & C++ Programming)', slug: 'c-and-c-plus-plus', category: 'subject' },
  { name: 'HTML and CSS', hindiName: 'एचटीएमएल एवं सीएसएस (HTML & CSS)', slug: 'html-and-css', category: 'subject' },
  { name: 'Python', hindiName: 'पायथन प्रोग्रामिंग (Python MCQ)', slug: 'python', category: 'subject' },
  { name: 'PHP', hindiName: 'पीएचपी (PHP Web Development)', slug: 'php', category: 'subject' },
  { name: 'MySQL', hindiName: 'माईएसक्यूएल (MySQL Database)', slug: 'mysql', category: 'subject' },
  { name: 'CTET', hindiName: 'सीटीईटी (CTET Teacher Eligibility Test)', slug: 'ctet', category: 'subject' },
  { name: 'UTET', hindiName: 'यूटीईटी (UTET Uttarakhand TET)', slug: 'utet', category: 'subject' },
  { name: 'Uttarakhand Fair', hindiName: 'उत्तराखंड के प्रमुख मेले (Uttarakhand Fairs & Festivals)', slug: 'uttarakhand-fair', category: 'subject' },
];

export const STATES_LIST = [
  { name: 'Andaman Nicobar', hindiName: 'अंडमान और निकोबार (Andaman & Nicobar)', slug: 'andaman-nicobar', category: 'state' },
  { name: 'Andhra Pradesh', hindiName: 'आंध्र प्रदेश (Andhra Pradesh)', slug: 'andhra-pradesh', category: 'state' },
  { name: 'Arunchal Pradesh', hindiName: 'अरुणाचल प्रदेश (Arunachal Pradesh)', slug: 'arunchal-pradesh', category: 'state' },
  { name: 'Assam', hindiName: 'असम (Assam)', slug: 'assam', category: 'state' },
  { name: 'Bihar', hindiName: 'बिहार (Bihar)', slug: 'bihar', category: 'state' },
  { name: 'Chandigarh', hindiName: 'चंडीगढ़ (Chandigarh)', slug: 'chandigarh', category: 'state' },
  { name: 'Chhatisgarh', hindiName: 'छत्तीसगढ़ (Chhattisgarh)', slug: 'chhatisgarh', category: 'state' },
  { name: 'Delhi', hindiName: 'दिल्ली (Delhi)', slug: 'delhi', category: 'state' },
  { name: 'Goa', hindiName: 'गोवा (Goa)', slug: 'goa', category: 'state' },
  { name: 'Gujarat', hindiName: 'गुजरात (Gujarat)', slug: 'gujarat', category: 'state' },
  { name: 'Haryana', hindiName: 'हरियाणा (Haryana)', slug: 'haryana', category: 'state' },
  { name: 'Himachal Pradesh', hindiName: 'हिमाचल प्रदेश (Himachal Pradesh)', slug: 'himachal-pradesh', category: 'state' },
  { name: 'Jammu & Kashmir', hindiName: 'जम्मू और कश्मीर (Jammu & Kashmir)', slug: 'jammu-kashmir', category: 'state' },
  { name: 'Jharkhand', hindiName: 'झारखंड (Jharkhand)', slug: 'jharkhand', category: 'state' },
  { name: 'Karnataka', hindiName: 'कर्नाटक (Karnataka)', slug: 'karnataka', category: 'state' },
  { name: 'Kerala', hindiName: 'केरल (Kerala)', slug: 'kerala', category: 'state' },
  { name: 'Madhya Pradesh', hindiName: 'मध्य प्रदेश (Madhya Pradesh)', slug: 'madhya-pradesh', category: 'state' },
  { name: 'Maharashtra', hindiName: 'महाराष्ट्र (Maharashtra)', slug: 'maharashtra', category: 'state' },
  { name: 'Manipur', hindiName: 'मणिपुर (Manipur)', slug: 'manipur', category: 'state' },
  { name: 'Meghalaya', hindiName: 'मेघालय (Meghalaya)', slug: 'meghalaya', category: 'state' },
  { name: 'Mizoram', hindiName: 'मिजोरम (Mizoram)', slug: 'mizoram', category: 'state' },
  { name: 'Nagaland', hindiName: 'नागालैंड (Nagaland)', slug: 'nagaland', category: 'state' },
  { name: 'Odisha', hindiName: 'ओडिशा (Odisha)', slug: 'odisha', category: 'state' },
  { name: 'Punjab', hindiName: 'पंजाब (Punjab)', slug: 'punjab', category: 'state' },
  { name: 'Rajasthan', hindiName: 'राजस्थान (Rajasthan)', slug: 'rajasthan', category: 'state' },
  { name: 'Sikkim', hindiName: 'सिक्किम (Sikkim)', slug: 'sikkim', category: 'state' },
  { name: 'Tamil Nadu', hindiName: 'तमिलनाडु (Tamil Nadu)', slug: 'tamil-nadu', category: 'state' },
  { name: 'Telangana', hindiName: 'तेलंगाना (Telangana)', slug: 'telangana', category: 'state' },
  { name: 'Tripura', hindiName: 'त्रिपुरा (Tripura)', slug: 'tripura', category: 'state' },
  { name: 'Uttar Pradesh', hindiName: 'उत्तर प्रदेश (Uttar Pradesh)', slug: 'uttar-pradesh', category: 'state' },
  { name: 'Uttarakhand', hindiName: 'उत्तराखंड (Uttarakhand)', slug: 'uttarakhand', category: 'state' },
  { name: 'West Bengal', hindiName: 'पश्चिम बंगाल (West Bengal)', slug: 'west-bengal', category: 'state' },
];

export const EXAMS_LIST = [
  { name: 'Group C', hindiName: 'समूह ग (Group C)', slug: 'group-c', category: 'exam', fullExamName: 'UKSSSC / UPSSSC Group C Exam' },
  { name: 'IAS', hindiName: 'संघ लोक सेवा आयोग सिविल सेवा (UPSC IAS)', slug: 'ias', category: 'exam', fullExamName: 'UPSC IAS Civil Services Prelims' },
  { name: 'PCS', hindiName: 'राज्य लोक सेवा आयोग (State PCS)', slug: 'pcs', category: 'exam', fullExamName: 'State PCS / State Public Service Commission' },
  { name: 'Lower PCS', hindiName: 'लोवर पीसीएस (Lower PCS)', slug: 'lower-pcs', category: 'exam', fullExamName: 'State Lower Subordinate Services (Lower PCS)' },
  { name: 'Railway', hindiName: 'रेलवे भर्ती परीक्षा (RRB NTPC, Group D & ALP)', slug: 'railway', category: 'exam', fullExamName: 'Railway RRB NTPC, Group D & ALP' },
  { name: 'SSC', hindiName: 'कर्मचारी चयन आयोग (SSC CGL, CHSL, MTS, GD)', slug: 'ssc', category: 'exam', fullExamName: 'SSC CGL, CHSL, MTS, GD & CPO' },
  { name: 'Bank PO', hindiName: 'बैंक भर्ती परीक्षा (IBPS / SBI PO & Clerk)', slug: 'bank-po', category: 'exam', fullExamName: 'Bank PO, Clerk, SBI & IBPS Exam' },
  { name: 'Police', hindiName: 'पुलिस भर्ती परीक्षा (Constable & SI Bharti)', slug: 'police', category: 'exam', fullExamName: 'State Police Constable, SI & Bharti' },
  { name: 'UKPSC', hindiName: 'उत्तराखंड लोक सेवा आयोग (UKPSC)', slug: 'ukpsc', category: 'exam', fullExamName: 'Uttarakhand Public Service Commission (UKPSC)' },
  { name: 'CTET', hindiName: 'केंद्रीय शिक्षक पात्रता परीक्षा (CTET)', slug: 'ctet', category: 'exam', fullExamName: 'Central Teacher Eligibility Test (CTET Paper 1 & 2)' },
  { name: 'UTET', hindiName: 'उत्तराखंड शिक्षक पात्रता परीक्षा (UTET)', slug: 'utet', category: 'exam', fullExamName: 'Uttarakhand Teacher Eligibility Test (UTET Paper 1 & 2)' },
  { name: 'B. Ed', hindiName: 'बी.एड प्रवेश परीक्षा (B.Ed Entrance)', slug: 'b-ed', category: 'exam', fullExamName: 'B.Ed Entrance Exam & Teaching Aptitude' },
  { name: 'CAT', hindiName: 'कॉमन एडमिशन टेस्ट (CAT MBA Entrance)', slug: 'cat', category: 'exam', fullExamName: 'Common Admission Test (CAT) MBA Entrance' },
  { name: 'CUET', hindiName: 'सीयूईटी प्रवेश परीक्षा (CUET UG / PG)', slug: 'cuet', category: 'exam', fullExamName: 'Common University Entrance Test (CUET UG / PG)' },
];

/**
 * Fetch dynamic SEO override and question count from backend
 */
export async function fetchMcqPageSeo({ slug, stateSlug, examSlug, topicSlug, subjectSlug, language = 'English', type }) {
  try {
    const apiBase = getApiBaseUrl();
    const params = new URLSearchParams();
    if (language) params.set('language', language);
    if (stateSlug) params.set('state', stateSlug);
    if (examSlug) params.set('exam', examSlug);
    if (topicSlug) params.set('topic', topicSlug);
    if (subjectSlug) params.set('subject', subjectSlug);
    if (!stateSlug && !examSlug && !topicSlug && !subjectSlug && slug) {
      params.set('slug', slug);
      if (type) params.set('type', type);
    }

    const res = await fetch(`${apiBase}/mcq-page-seo/by-key?${params.toString()}`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json?.data || null;
  } catch (err) {
    return null;
  }
}

/**
 * Identify taxonomy info and SEO metadata based on slug, language, and question count
 */
export function getTaxonomyInfo(slug, language = 'English', questionCount = 0) {
  const isHindi = String(language || '').toLowerCase() === 'hindi';
  const countPrefix = Number(questionCount) > 0 ? `${Number(questionCount)}+ ` : '';

  if (!slug) {
    return {
      type: 'subject',
      slug: 'general-knowledge',
      language: isHindi ? 'Hindi' : 'English',
      name: isHindi ? 'सामान्य ज्ञान (General Knowledge)' : 'General Knowledge',
      rawName: 'General Knowledge',
      breadcrumbCategory: 'Subjects',
      breadcrumbCatLink: '/subjects',
      h1: isHindi
        ? `${countPrefix}सामान्य ज्ञान (GK) बहुविकल्पीय प्रश्न उत्तर सहित (हिन्दी)`
        : `${countPrefix}General Knowledge Questions with Answers in English | GK MCQ Quiz`,
      title: isHindi
        ? `${countPrefix}General Knowledge MCQ Questions in Hindi with Answers | सामान्य ज्ञान प्रश्नोत्तरी`
        : `${countPrefix}General Knowledge MCQ Questions with Answers`,
      description: isHindi
        ? `प्रतियोगी परीक्षाओं (SSC, UPSC, State PCS, Railway, Police, Bank, Teaching) के लिए सामान्य ज्ञान (GK) के ${countPrefix}महत्वपूर्ण बहुविकल्पीय प्रश्न उत्तर और विस्तृत व्याख्या सहित हल करें।`
        : `Practice ${countPrefix}General Knowledge MCQ questions with answers and detailed explanations in English for competitive exams like SSC, UPSC, State PCS, Railway, Bank, and Teaching exams.`,
      subtitle: isHindi
        ? 'सामान्य ज्ञान (GK) के महत्वपूर्ण बहुविकल्पीय प्रश्न (MCQ) व्याख्या और सही उत्तर सहित'
        : 'Practice General Knowledge Multiple Choice Questions with Verified Answers & Detailed Explanations',
      tag: isHindi ? 'विषयवार तैयारी' : 'Subject Prep',
      queryParamKey: 'subject',
    };
  }

  const cleanSlug = String(slug).toLowerCase().trim();

  // Check Exams
  const foundExam = EXAMS_LIST.find((e) => e.slug === cleanSlug);
  if (foundExam) {
    const displayName = isHindi ? (foundExam.hindiName || `${foundExam.name} परीक्षा`) : `${foundExam.name} MCQ`;
    return {
      type: 'exam',
      slug: foundExam.slug,
      language: isHindi ? 'Hindi' : 'English',
      name: displayName,
      rawName: foundExam.name,
      breadcrumbCategory: 'Exams',
      breadcrumbCatLink: '/syllabus',
      h1: isHindi
        ? `${countPrefix}${foundExam.hindiName || foundExam.name} परीक्षा प्रश्न उत्तर सहित (हिन्दी)`
        : `${countPrefix}${foundExam.name} MCQ Questions with Answers in English | ${foundExam.fullExamName}`,
      title: isHindi
        ? `${countPrefix}${foundExam.name} परीक्षा MCQ प्रश्न उत्तर सहित (हिन्दी) | ${foundExam.fullExamName}`
        : `${countPrefix}${foundExam.name} MCQ Questions with Answers in English | ${foundExam.fullExamName}`,
      description: isHindi
        ? `${foundExam.fullExamName} की तैयारी के लिए ${countPrefix}${foundExam.name} के महत्वपूर्ण प्रश्नोत्तर एवं व्याख्या सहित हल। प्रतियोगी परीक्षाओं के लिए सर्वश्रेष्ठ हिन्दी MCQ क्विज।`
        : `Practice ${countPrefix}${foundExam.name} MCQ questions with answers and step-by-step solutions in English. Solved previous year objective papers for ${foundExam.fullExamName}.`,
      subtitle: isHindi
        ? `${foundExam.fullExamName} के लिए महत्वपूर्ण पिछले वर्षों के बहुविकल्पीय प्रश्न (MCQ) हिन्दी में हल करें`
        : `Practice ${foundExam.fullExamName} Previous Year Questions & Mock MCQs with Verified Answers in English`,
      tag: isHindi ? 'परीक्षा तैयारी' : 'Exam Prep',
      queryParamKey: 'exam',
    };
  }

  // Check States
  const foundState = STATES_LIST.find((s) => s.slug === cleanSlug);
  if (foundState) {
    const displayName = isHindi ? (foundState.hindiName || `${foundState.name} सामान्य ज्ञान`) : `${foundState.name} GK`;
    return {
      type: 'state',
      slug: foundState.slug,
      language: isHindi ? 'Hindi' : 'English',
      urlPath: isHindi ? `/state/${foundState.slug}/hindi-language/mcq-questions` : `/state/${foundState.slug}/mcq-questions`,
      name: displayName,
      rawName: foundState.name,
      breadcrumbCategory: 'State GK',
      breadcrumbCatLink: '/subjects',
      h1: isHindi
        ? `${countPrefix}${foundState.hindiName || foundState.name} सामान्य ज्ञान (GK) प्रश्न उत्तर सहित (हिन्दी)`
        : `${countPrefix}${foundState.name} GK Questions with Answers in English | State MCQ Quiz`,
      title: isHindi
        ? `${countPrefix}${foundState.name} सामान्य ज्ञान MCQ प्रश्न उत्तर सहित (हिन्दी) | State GK Quiz`
        : `${countPrefix}${foundState.name} GK Questions with Answers in English | State MCQ Quiz`,
      description: isHindi
        ? `${foundState.name} सरकारी नौकरी, राज्य PSC, पुलिस भर्ती व अन्य प्रतियोगी परीक्षाओं के लिए ${countPrefix}महत्वपूर्ण सामान्य ज्ञान (GK) वस्तुनिष्ठ प्रश्न उत्तर और व्याख्या सहित हल करें।`
        : `Practice ${countPrefix}${foundState.name} GK MCQ questions with answers in English for State Govt Exams, PSC, Police Bharti, and Competitive Tests.`,
      subtitle: isHindi
        ? `${foundState.name} सामान्य ज्ञान (GK) के महत्वपूर्ण बहुविकल्पीय प्रश्न एवं उत्तर हिन्दी में`
        : `Practice ${foundState.name} General Knowledge Multiple Choice Questions with Answers & Explanations in English`,
      tag: isHindi ? 'राज्य सामान्य ज्ञान' : 'State Preparation',
      queryParamKey: 'state',
    };
  }

  // Check Subjects
  const foundSub = SUBJECTS_LIST.find((s) => s.slug === cleanSlug);
  if (foundSub) {
    const displayName = isHindi ? (foundSub.hindiName || `${foundSub.name} (हिन्दी)`) : foundSub.name;
    return {
      type: 'subject',
      slug: foundSub.slug,
      language: isHindi ? 'Hindi' : 'English',
      name: displayName,
      rawName: foundSub.name,
      breadcrumbCategory: 'Subjects',
      breadcrumbCatLink: '/subjects',
      h1: isHindi
        ? `${countPrefix}${foundSub.hindiName || foundSub.name} बहुविकल्पीय प्रश्न उत्तर सहित (हिन्दी)`
        : `${countPrefix}${foundSub.name} Questions with Answers in English | ${foundSub.name} MCQ Quiz`,
      title: isHindi
        ? `${countPrefix}${foundSub.name} MCQ Questions in Hindi with Answers | प्रश्नोत्तरी`
        : `${countPrefix}${foundSub.name} MCQ Questions with Answers in English`,
      description: isHindi
        ? `प्रतियोगी परीक्षाओं (SSC, UPSC, State PCS, Railway, Police, Bank, Teaching) के लिए ${foundSub.hindiName || foundSub.name} के ${countPrefix}महत्वपूर्ण बहुविकल्पीय प्रश्न उत्तर और विस्तृत व्याख्या सहित हल करें।`
        : `Practice ${countPrefix}${foundSub.name} MCQ questions with answers and detailed explanations in English for competitive exams like SSC, UPSC, State PCS, Railway, Bank, and Teaching exams. Solved objective practice questions.`,
      subtitle: isHindi
        ? `${foundSub.hindiName || foundSub.name} के महत्वपूर्ण बहुविकल्पीय प्रश्न (MCQ) व्याख्या और सही उत्तर सहित`
        : `Practice ${foundSub.name} Multiple Choice Questions with Answers & Explanations in English`,
      tag: isHindi ? 'विषयवार तैयारी' : 'Subject Prep',
      queryParamKey: 'subject',
    };
  }

  // Fallback Formatted
  const formatted = cleanSlug
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');

  return {
    type: 'subject',
    slug: cleanSlug,
    language: isHindi ? 'Hindi' : 'English',
    name: isHindi ? `${formatted} (हिन्दी)` : formatted,
    rawName: formatted,
    breadcrumbCategory: 'Subjects',
    breadcrumbCatLink: '/subjects',
    h1: isHindi
      ? `${countPrefix}${formatted} बहुविकल्पीय प्रश्न उत्तर सहित (हिन्दी)`
      : `${countPrefix}${formatted} Questions with Answers in English | ${formatted} MCQ Quiz`,
    title: isHindi
      ? `${countPrefix}${formatted} MCQ Questions in Hindi with Answers`
      : `${countPrefix}${formatted} MCQ Questions with Answers in English`,
    description: isHindi
      ? `प्रतियोगी परीक्षाओं के लिए ${formatted} के ${countPrefix}महत्वपूर्ण बहुविकल्पीय प्रश्न उत्तर सहित हल करें।`
      : `Practice ${countPrefix}${formatted} MCQ questions with answers and explanations in English for competitive exams.`,
    subtitle: isHindi
      ? `${formatted} के महत्वपूर्ण बहुविकल्पीय प्रश्न (MCQ) उत्तर व व्याख्या सहित`
      : `Practice ${formatted} Multiple Choice Questions with Answers & Explanations in English`,
    tag: isHindi ? 'विषयवार तैयारी' : 'Subject Prep',
    queryParamKey: 'subject',
  };
}

/**
 * Identify taxonomy info for hierarchical State + Exam MCQ pages
 * Example: /state/uttarakhand/ukpsc/mcq-questions or /state/uttarakhand/ukpsc/hindi-language/mcq-questions
 */
export function getStateExamTaxonomyInfo(stateSlug, examSlug, language = 'English', questionCount = 0) {
  const isHindi = String(language || '').toLowerCase() === 'hindi';
  const cleanState = (stateSlug || '').toLowerCase().trim();
  const cleanExam = (examSlug || '').toLowerCase().trim();
  const countPrefix = Number(questionCount) > 0 ? `${Number(questionCount)}+ ` : '';

  const foundState = STATES_LIST.find((s) => s.slug === cleanState);
  const foundExam = EXAMS_LIST.find((e) => e.slug === cleanExam);

  const stateName = foundState
    ? foundState.name
    : cleanState.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  const examName = foundExam
    ? foundExam.name
    : cleanExam.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  const fullExamName = foundExam?.fullExamName || `${stateName} ${examName} Examination`;

  return {
    type: 'state_exam',
    stateSlug: cleanState,
    stateName,
    examSlug: cleanExam,
    examName,
    fullExamName,
    language: isHindi ? 'Hindi' : 'English',
    urlPath: isHindi
      ? `/state/${cleanState}/${cleanExam}/hindi-language/mcq-questions`
      : `/state/${cleanState}/${cleanExam}/mcq-questions`,
    name: isHindi ? `${stateName} ${examName} (हिन्दी)` : `${stateName} ${examName}`,
    rawName: `${stateName} ${examName}`,
    breadcrumbCategory: `${stateName} Exams`,
    breadcrumbCatLink: `/state/${cleanState}/mcq-questions`,
    h1: isHindi
      ? `${countPrefix}${stateName} ${examName} परीक्षा प्रश्नोत्तरी (हिन्दी) | उत्तर व व्याख्या सहित`
      : `${countPrefix}${stateName} ${examName} Questions with Answers in English | ${examName} MCQ Test`,
    title: isHindi
      ? `${countPrefix}${stateName} ${examName} परीक्षा MCQ प्रश्न उत्तर सहित (हिन्दी) | Solved Papers`
      : `${countPrefix}${stateName} ${examName} MCQ Questions with Answers in English (Solved Papers & Practice)`,
    description: isHindi
      ? `${stateName} ${fullExamName} की तैयारी के लिए ${countPrefix}${examName} के महत्वपूर्ण बहुविकल्पीय प्रश्नोत्तर एवं विस्तृत व्याख्या सहित हल।`
      : `Practice ${countPrefix}${stateName} ${examName} MCQ questions with answers and step-by-step solutions in English. Solved previous year objective papers for ${fullExamName}.`,
    subtitle: isHindi
      ? `${stateName} ${fullExamName} के महत्वपूर्ण पिछले वर्षों के बहुविकल्पीय प्रश्न (MCQ) हिन्दी में हल करें`
      : `Practice ${stateName} ${examName} Multiple Choice Questions with Verified Answers & Detailed Explanations in English`,
    tag: `${stateName} ${examName} Prep`,
    queryParamKey: 'state_exam',
  };
}


const STANDARD_TOPIC_NAMES = {
  river: 'Rivers & Water Bodies',
  rivers: 'Rivers & Water Bodies',
  mountain: 'Mountains & Peaks',
  mountains: 'Mountains & Peaks',
  glacier: 'Glaciers & Lakes',
  glaciers: 'Glaciers & Lakes',
  pass: 'Passes & Valleys',
  passes: 'Passes & Valleys',
  dam: 'Dams & Hydro Projects',
  dams: 'Dams & Hydro Projects',
  geography: 'Geography & Environment',
  history: 'History & Heritage',
  culture: 'Culture, Fairs & Festivals',
  economy: 'Economy & Agriculture',
  districts: 'Districts & Administration',
  wildlife: 'Wildlife & National Parks',
  temples: 'Temples & Pilgrimage',
};

const STANDARD_TOPIC_NAMES_HI = {
  river: 'नदियां एवं जल निकाय (Rivers)',
  rivers: 'नदियां एवं जल निकाय (Rivers)',
  mountain: 'पर्वत एवं प्रमुख चोटियां (Mountains)',
  mountains: 'पर्वत एवं प्रमुख चोटियां (Mountains)',
  glacier: 'ग्लेशियर एवं प्रमुख ताल (Glaciers)',
  glaciers: 'ग्लेशियर एवं प्रमुख ताल (Glaciers)',
  pass: 'प्रमुख दर्रे एवं घाटियां (Passes)',
  passes: 'प्रमुख दर्रे एवं घाटियां (Passes)',
  dam: 'बांध एवं जलविद्युत परियोजनाएं (Dams)',
  dams: 'बांध एवं जलविद्युत परियोजनाएं (Dams)',
  geography: 'भूगोल एवं पर्यावरण (Geography)',
  history: 'इतिहास एवं ऐतिहासिक धरोहर (History)',
  culture: 'संस्कृति, मेले एवं लोक परंपराएं (Culture)',
  economy: 'अर्थव्यवस्था एवं कृषि (Economy)',
  districts: 'जिले एवं प्रशासनिक व्यवस्था (Districts)',
  wildlife: 'वन्यजीव अभयारण्य एवं राष्ट्रीय उद्यान (Wildlife)',
  temples: 'प्रमुख मंदिर एवं धार्मिक स्थल (Temples)',
};

const formatSlugTitle = (slug = '') =>
  String(slug || '')
    .trim()
    .split('-')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');

export function buildSubjectMcqUrl({
  subjectSlug = 'general-knowledge',
  stateSlug = '',
  topicSlug = '',
  language = 'English',
} = {}) {
  const cleanSub = String(subjectSlug || 'general-knowledge').toLowerCase().trim();
  const cleanState = String(stateSlug || '').toLowerCase().trim();
  const cleanTopic = String(topicSlug || '').toLowerCase().trim();
  const isHindi = ['hindi', 'hi'].includes(String(language || '').toLowerCase().trim());

  const parts = [cleanSub];
  if (cleanState) parts.push(cleanState);
  if (cleanTopic) parts.push(cleanTopic);
  if (isHindi) parts.push('hindi-language');
  return `/${parts.join('/')}/mcq-questions`;
}

export function getSubjectComboTaxonomyInfo({
  subjectSlug = 'general-knowledge',
  stateSlug = '',
  topicSlug = '',
  language = 'English',
  questionCount = 0,
} = {}) {
  const cleanSub = String(subjectSlug || 'general-knowledge').toLowerCase().trim();
  const cleanState = String(stateSlug || '').toLowerCase().trim();
  const cleanTopic = String(topicSlug || '').toLowerCase().trim();

  if (!cleanState && !cleanTopic) {
    return getTaxonomyInfo(cleanSub, language, questionCount);
  }

  const isHindi = ['hindi', 'hi'].includes(String(language || '').toLowerCase().trim());
  const countPrefix = Number(questionCount) > 0 ? `${Number(questionCount)}+ ` : '';

  const foundSub = SUBJECTS_LIST.find((s) => s.slug === cleanSub);
  const subjectName = foundSub ? foundSub.name : formatSlugTitle(cleanSub);
  const subjectHindi = foundSub?.hindiName || `${subjectName} (हिन्दी)`;

  const foundState = cleanState ? STATES_LIST.find((s) => s.slug === cleanState) : null;
  const stateName = foundState ? foundState.name : formatSlugTitle(cleanState);
  const stateHindi = foundState?.hindiName || stateName;

  const topicName = cleanTopic
    ? (isHindi
      ? (STANDARD_TOPIC_NAMES_HI[cleanTopic] || formatSlugTitle(cleanTopic))
      : (STANDARD_TOPIC_NAMES[cleanTopic] || formatSlugTitle(cleanTopic)))
    : '';

  const type =
    cleanState && cleanTopic
      ? 'subject_state_topic'
      : cleanState
        ? 'subject_state'
        : 'subject_topic';

  const contextLabel = cleanState && cleanTopic
    ? `${stateName} ${subjectName} (${topicName})`
    : cleanState
      ? `${stateName} ${subjectName}`
      : `${subjectName} (${topicName})`;

  const contextLabelHi = cleanState && cleanTopic
    ? `${stateHindi} ${subjectHindi} (${topicName})`
    : cleanState
      ? `${stateHindi} ${subjectHindi}`
      : `${subjectHindi} (${topicName})`;

  return {
    type,
    slug: cleanSub,
    subjectSlug: cleanSub,
    subjectName,
    stateSlug: cleanState,
    stateName,
    topicSlug: cleanTopic,
    topicName,
    language: isHindi ? 'Hindi' : 'English',
    urlPath: buildSubjectMcqUrl({
      subjectSlug: cleanSub,
      stateSlug: cleanState,
      topicSlug: cleanTopic,
      language,
    }),
    name: isHindi ? `${contextLabelHi}` : contextLabel,
    rawName: contextLabel,
    breadcrumbCategory: subjectName,
    breadcrumbCatLink: buildSubjectMcqUrl({ subjectSlug: cleanSub, language }),
    h1: isHindi
      ? `${countPrefix}${contextLabelHi} बहुविकल्पीय प्रश्न उत्तर सहित (हिन्दी)`
      : `${countPrefix}${contextLabel} MCQ Questions with Answers in English`,
    title: isHindi
      ? `${countPrefix}${contextLabelHi} MCQ प्रश्न उत्तर सहित`
      : `${countPrefix}${contextLabel} MCQ Questions with Answers in English`,
    description: isHindi
      ? `प्रतियोगी परीक्षाओं के लिए ${contextLabelHi} के ${countPrefix}महत्वपूर्ण बहुविकल्पीय प्रश्न उत्तर एवं विस्तृत व्याख्या सहित हल करें।`
      : `Practice ${countPrefix}${contextLabel} multiple choice questions with verified answers and detailed explanations in English for competitive exams.`,
    subtitle: isHindi
      ? `${contextLabelHi} के महत्वपूर्ण बहुविकल्पीय प्रश्न (MCQ) व्याख्या और सही उत्तर सहित`
      : `Practice ${contextLabel} Multiple Choice Questions with Answers & Explanations in English`,
    tag: cleanState ? `${stateName} GK` : 'Subject Topic Prep',
    queryParamKey: type,
  };
}

export async function resolveMultiSegmentMcqRoute({
  slug = '',
  subSlug = '',
  topicSlug = '',
  forceHindi = false,
} = {}) {
  const cleanSlug = String(slug || '').toLowerCase().trim();
  const cleanSub = String(subSlug || '').toLowerCase().trim();
  const cleanThird = String(topicSlug || '').toLowerCase().trim();

  const isSubHindi = cleanSub === 'hindi-language' || cleanSub === 'hindi';
  const isThirdHindi = cleanThird === 'hindi-language' || cleanThird === 'hindi';
  const isHindi = forceHindi || isSubHindi || isThirdHindi;
  const language = isHindi ? 'Hindi' : 'English';

  const isKnownStateSlug = (val) => STATES_LIST.some((s) => s.slug === val);
  const isKnownSubjectSlug = (val) => SUBJECTS_LIST.some((s) => s.slug === val);

  // Case 1: /{slug}/hindi-language/mcq-questions (single-taxonomy Hindi route)
  if (isSubHindi && !cleanThird && !forceHindi) {
    const seoData = await fetchMcqPageSeo({ slug: cleanSlug, language: 'Hindi' });
    const count = seoData?.question_count || 0;
    const taxInfo = getTaxonomyInfo(cleanSlug, 'Hindi', count);
    const englishUrl = `https://educationmasters.in/${cleanSlug}/mcq-questions/`;
    const hindiUrl = `https://educationmasters.in/${cleanSlug}/hindi-language/mcq-questions/`;
    return {
      language,
      seoData,
      questionCount: count,
      taxInfo,
      canonicalUrl: seoData?.seo?.canonical_url || hindiUrl,
      englishCanonical: englishUrl,
      hindiCanonical: hindiUrl,
      initialProps: {
        initialSlug: cleanSlug,
        initialSubjectName: taxInfo.name,
        initialLanguage: 'Hindi',
      },
    };
  }

  // Determine effective secondary/tertiary segments (strip hindi-language from cleanThird if present)
  const effectiveThird = isThirdHindi ? '' : cleanThird;

  // Case 2: Legacy /{state}/{exam}/mcq-questions when first segment is a known State (and not 3-segment)
  if (!effectiveThird && !isKnownSubjectSlug(cleanSlug) && isKnownStateSlug(cleanSlug)) {
    const seoData = await fetchMcqPageSeo({ stateSlug: cleanSlug, examSlug: cleanSub, language });
    const count = seoData?.question_count || 0;
    const taxInfo = getStateExamTaxonomyInfo(cleanSlug, cleanSub, language, count);
    const englishUrl = `https://educationmasters.in/${cleanSlug}/${cleanSub}/mcq-questions/`;
    const hindiUrl = `https://educationmasters.in/${cleanSlug}/${cleanSub}/hindi-language/mcq-questions/`;
    return {
      language,
      seoData,
      questionCount: count,
      taxInfo,
      canonicalUrl: seoData?.seo?.canonical_url || (isHindi ? hindiUrl : englishUrl),
      englishCanonical: englishUrl,
      hindiCanonical: hindiUrl,
      initialProps: {
        initialSlug: cleanSlug,
        initialExamSlug: cleanSub,
        initialSubjectName: taxInfo.name,
        initialLanguage: language,
      },
    };
  }

  // Case 3: Subject + State, Subject + Topic, or Subject + State + Topic
  let resolvedStateSlug = '';
  let resolvedTopicSlug = '';

  if (effectiveThird) {
    resolvedStateSlug = cleanSub;
    resolvedTopicSlug = effectiveThird;
  } else if (isKnownStateSlug(cleanSub)) {
    resolvedStateSlug = cleanSub;
  } else {
    resolvedTopicSlug = cleanSub;
  }

  const seoData = await fetchMcqPageSeo({
    subjectSlug: cleanSlug,
    stateSlug: resolvedStateSlug,
    topicSlug: resolvedTopicSlug,
    language,
  });
  const count = seoData?.question_count || 0;
  const taxInfo = getSubjectComboTaxonomyInfo({
    subjectSlug: cleanSlug,
    stateSlug: resolvedStateSlug,
    topicSlug: resolvedTopicSlug,
    language,
    questionCount: count,
  });

  const englishPath = buildSubjectMcqUrl({
    subjectSlug: cleanSlug,
    stateSlug: resolvedStateSlug,
    topicSlug: resolvedTopicSlug,
    language: 'English',
  });
  const hindiPath = buildSubjectMcqUrl({
    subjectSlug: cleanSlug,
    stateSlug: resolvedStateSlug,
    topicSlug: resolvedTopicSlug,
    language: 'Hindi',
  });
  const englishUrl = `https://educationmasters.in${englishPath}/`;
  const hindiUrl = `https://educationmasters.in${hindiPath}/`;

  return {
    language,
    seoData,
    questionCount: count,
    taxInfo,
    canonicalUrl: seoData?.seo?.canonical_url || (isHindi ? hindiUrl : englishUrl),
    englishCanonical: englishUrl,
    hindiCanonical: hindiUrl,
    initialProps: {
      initialSlug: cleanSlug,
      initialStateSlug: resolvedStateSlug,
      initialTopicSlug: resolvedTopicSlug,
      initialSubjectName: taxInfo.name,
      initialLanguage: language,
    },
  };
}

export async function buildMultiSegmentMcqMetadata(routeArgs = {}) {
  const {
    taxInfo,
    seoData,
    canonicalUrl,
    englishCanonical,
    hindiCanonical,
  } = await resolveMultiSegmentMcqRoute(routeArgs);

  const seo = seoData?.seo;
  const metaTitle = stripTitleBrandSuffix(seo?.meta_title || taxInfo.title);
  const metaDesc = seo?.meta_description || taxInfo.description;
  const metaKeywords =
    seo?.meta_keywords ||
    `${taxInfo.rawName || taxInfo.name} MCQ questions, ${taxInfo.rawName || taxInfo.name} objective questions, solved previous year questions`;

  return {
    title: metaTitle,
    description: metaDesc,
    keywords: metaKeywords,
    openGraph: {
      title: metaTitle,
      description: metaDesc,
      url: canonicalUrl,
      siteName: 'Education Masters',
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: metaTitle,
      description: metaDesc,
    },
    alternates: {
      canonical: canonicalUrl,
      languages: {
        en: englishCanonical,
        hi: hindiCanonical,
      },
    },
  };
}

export function getStateTopicTaxonomyInfo(stateSlug, topicSlug, language = 'English', questionCount = 0) {
  const isHindi = String(language || '').toLowerCase() === 'hindi';
  const cleanState = (stateSlug || '').toLowerCase().trim();
  const cleanTopic = (topicSlug || '').toLowerCase().trim();
  const countPrefix = Number(questionCount) > 0 ? `${Number(questionCount)}+ ` : '';

  const foundState = STATES_LIST.find((s) => s.slug === cleanState);
  const stateName = foundState ? foundState.name : formatSlugTitle(cleanState);

  const topicName = isHindi
    ? (STANDARD_TOPIC_NAMES_HI[cleanTopic] || formatSlugTitle(cleanTopic))
    : (STANDARD_TOPIC_NAMES[cleanTopic] || formatSlugTitle(cleanTopic));

  return {
    type: 'state_topic',
    stateSlug: cleanState,
    stateName,
    topicSlug: cleanTopic,
    topicName,
    language: isHindi ? 'Hindi' : 'English',
    urlPath: isHindi
      ? `/state/${cleanState}/${cleanTopic}/hindi-language/mcq-questions`
      : `/state/${cleanState}/${cleanTopic}/mcq-questions`,
    name: isHindi ? `${stateName} ${topicName} (हिन्दी)` : `${stateName} ${topicName}`,
    rawName: `${stateName} ${topicName}`,
    breadcrumbCategory: `${stateName} GK`,
    breadcrumbCatLink: `/state/${cleanState}/mcq-questions`,
    h1: isHindi
      ? `${countPrefix}${stateName} ${topicName} MCQ प्रश्न उत्तर सहित (हिन्दी) | State GK Quiz`
      : `${countPrefix}${stateName} ${topicName} Questions with Answers in English | State MCQ Quiz`,
    title: isHindi
      ? `${countPrefix}${stateName} ${topicName} GK प्रश्नोत्तर (हिन्दी) | State Topic MCQ Quiz`
      : `${countPrefix}${stateName} ${topicName} Questions with Answers in English | State MCQ Quiz`,
    description: isHindi
      ? `${stateName} के ${topicName} से संबंधित ${countPrefix}महत्वपूर्ण बहुविकल्पीय प्रश्नोत्तर (MCQs) विस्तृत व्याख्या सहित हिन्दी में हल करें। राज्य स्तरीय प्रतियोगी परीक्षाओं की तैयारी के लिए उपयोगी।`
      : `Practice ${countPrefix}${stateName} ${topicName} General Knowledge Multiple Choice Questions with verified answers and explanations in English. Important objective questions on ${topicName} of ${stateName} for government job exams.`,
    subtitle: isHindi
      ? `${stateName} ${topicName} से जुड़े महत्वपूर्ण प्रश्नोत्तर व्याख्या सहित`
      : `Practice ${stateName} ${topicName} Multiple Choice Questions with Answers & Explanations in English`,
    tag: `${stateName} ${topicName}`,
    queryParamKey: 'state_topic',
  };
}
