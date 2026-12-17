import express from 'express';
import admitCardRoutes from './admitCard.routes.js';
import authRoutes from './auth.routes.js';
import userRoutes from './user.routes.js';
import blogRoutes from './blog.routes.js';
import jobRoutes from './job.routes.js';
import instituteRoutes from './institute.routes.js';
import courseRoutes from './course.routes.js';
import instituteCategoryRoutes from './instituteCategory.routes.js';
import courseCategoryRoutes from './courseCategory.routes.js';
import facilityRoutes from './facility.routes.js';
import mediaRoutes from './media.routes.js';
import statsRoutes from './stats.routes.js';
import questionRoutes from './question.routes.js';
import categoryRoutes from './category.routes.js';
import departmentRoutes from './department.routes.js';
import stateRoutes from './state.routes.js';
import studyClassRoutes from './studyClass.routes.js';
import countryRoutes from './country.routes.js';
import cityRoutes from './city.routes.js';
import tagRoutes from './tag.routes.js';
import resultRoutes from './result.routes.js';
import examRoutes from './exam.routes.js';
import subjectRoutes from './subject.routes.js';
import topicRoutes from './topic.routes.js';
import topicGroupRoutes from './topicGroup.routes.js';
import searchRoutes from './search.routes.js';
import subscriberRoutes from './subscriber.routes.js';
import mockTestSeriesRoutes from './mockTestSeries.routes.js';
import mockTestRoutes from './mockTest.routes.js';
import mockTestQuestionRoutes from './mockTestQuestion.routes.js';
import mockTestPlanRoutes from './mockTestPlan.routes.js';
import institutePlanRoutes from './institutePlan.routes.js';
import paymentRoutes from './payment.routes.js';
import backupRoutes from './backup.routes.js';
import stickyNoteRoutes from './stickyNote.routes.js';
import sitemapRoutes from './sitemap.routes.js';
import settingsRoutes from './settings.routes.js';
import whatsappRoutes from './whatsapp.routes.js';
import smtpRoutes from './smtp.routes.js';
import questionReportRoutes from './questionReport.routes.js';
import advertRoutes from './advert.routes.js';
import instituteReviewRoutes from './instituteReview.routes.js';
import leadRoutes from './lead.routes.js';
import mcqPageSeoRoutes from './mcqPageSeo.routes.js';
import syllabusRoutes from './syllabus.routes.js';
import popupTrackerRoutes from './popupTracker.routes.js';
import courseGuideRoutes from './courseGuide.routes.js';
import toolRoutes from './tool.routes.js';

import { getPublicAuthorsList } from '../controllers/user.controller.js';

const router = express.Router();

// Base API Route
router.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Education Masters REST API Service',
    status: 'active',
    version: 'v1',
    timestamp: new Date().toISOString(),
    availableRoutes: {
      auth: '/auth',
      users: '/users',
      blogs: '/blogs',
      jobs: '/jobs',
      admitCards: '/admit-cards',
      results: '/results',
      syllabus: '/syllabus',
      mcqs: '/mcqs',
      questions: '/questions',
      mockTests: '/mock-tests',
      mockTestSeries: '/mock-test-series',
      mockTestPlans: '/mock-test-plans',
      institutePlans: '/institute-plans',
      stickyNotes: '/sticky-notes',
      institutes: '/institutes',
      courses: '/courses',
      facilities: '/facilities',
      categories: '/categories',
      departments: '/departments',
      exams: '/exams',
      subjects: '/subjects',
      classes: '/classes',
      topics: '/topics',
      topicGroups: '/topic-groups',
      states: '/states',
      countries: '/countries',
      tags: '/tags',
      adverts: '/adverts',
      media: '/media',
      stats: '/stats',
      search: '/search',
      subscribers: '/subscribers',
      authors: '/authors',
      payments: '/payments',
    },
  });
});

router.use('/sitemap', sitemapRoutes);
router.use('/settings', settingsRoutes);
router.use('/whatsapp', whatsappRoutes);
router.use('/smtp', smtpRoutes);
router.use('/backup', backupRoutes);
router.use('/sticky-notes', stickyNoteRoutes);
router.use('/sticky-note', stickyNoteRoutes);
router.use('/payments', paymentRoutes);
router.use('/mock-test-series', mockTestSeriesRoutes);
router.use('/mock-tests', mockTestRoutes);
router.use('/mock-test-questions', mockTestQuestionRoutes);
router.use('/mock-test-plans', mockTestPlanRoutes);
router.use('/institute-plans', institutePlanRoutes);
router.use('/subscribers', subscriberRoutes);
router.use('/subscriber', subscriberRoutes);
router.get('/authors', getPublicAuthorsList);
router.use('/search', searchRoutes);
router.use('/admit-cards', admitCardRoutes);
router.use('/admit-card', admitCardRoutes);
router.use('/results', resultRoutes);
router.use('/result', resultRoutes);
router.use('/syllabus', syllabusRoutes);
router.use('/syllabuses', syllabusRoutes);
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/author', userRoutes);
router.use('/blogs', blogRoutes);
router.use('/jobs', jobRoutes);
router.use('/job', jobRoutes);
router.use('/institutes', instituteRoutes);
router.use('/institute', instituteRoutes);
router.use('/institute-leads', leadRoutes);
router.use('/institute-lead', leadRoutes);
router.use('/leads', leadRoutes);
router.use('/institute-reviews', instituteReviewRoutes);
router.use('/institute-review', instituteReviewRoutes);
router.use('/courses', courseRoutes);
router.use('/course', courseRoutes);
router.use('/institute-categories', instituteCategoryRoutes);
router.use('/institute-category', instituteCategoryRoutes);
router.use('/course-categories', courseCategoryRoutes);
router.use('/course-category', courseCategoryRoutes);
router.use('/facilities', facilityRoutes);
router.use('/facility', facilityRoutes);
router.use('/media', mediaRoutes);
router.use('/stats', statsRoutes);
router.use('/mcqs', questionRoutes);
router.use('/questions', questionRoutes);
router.use('/categories', categoryRoutes);
router.use('/departments', departmentRoutes);
router.use('/department', departmentRoutes);
router.use('/countries', countryRoutes);
router.use('/country', countryRoutes);
router.use('/tags', tagRoutes);
router.use('/tag', tagRoutes);
router.use('/states', stateRoutes);
router.use('/classes', studyClassRoutes);
router.use('/class', studyClassRoutes);
router.use('/districts', stateRoutes);
router.use('/cities', cityRoutes);
router.use('/city', cityRoutes);
router.use('/exams', examRoutes);
router.use('/exam', examRoutes);
router.use('/subjects', subjectRoutes);
router.use('/subject', subjectRoutes);
router.use('/topics', topicRoutes);
router.use('/topic', topicRoutes);
router.use('/topic-groups', topicGroupRoutes);
router.use('/topic-group', topicGroupRoutes);
router.use('/question-reports', questionReportRoutes);
router.use('/questions/reports', questionReportRoutes);
router.use('/adverts', advertRoutes);
router.use('/ads', advertRoutes);
router.use('/mcq-page-seo', mcqPageSeoRoutes);
router.use('/mcq-seo', mcqPageSeoRoutes);
router.use('/popup-tracker', popupTrackerRoutes);
router.use('/course-pages', courseGuideRoutes);
router.use('/course-page', courseGuideRoutes);
router.use('/tools', toolRoutes);
router.use('/tool', toolRoutes);

export default router;
