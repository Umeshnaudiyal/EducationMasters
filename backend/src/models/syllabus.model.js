import mongoose from 'mongoose';

const syllabusSchema = new mongoose.Schema(
  {
    sql_id: { type: Number, index: true },
    job_id: { type: Number, default: 0, index: true },
    title: {
      type: String,
      required: [true, 'Syllabus title is required.'],
      trim: true,
      minlength: [3, 'Syllabus title must be at least 3 characters long.'],
    },
    slug: { type: String, required: true, index: true, trim: true },
    status: { type: String, default: 'publish', index: true },

    // Core Exam & Post Details
    post: { type: String, default: '' }, // Exam Name / Post Title
    dept: { type: String, default: '' }, // Conducting Authority / Department
    desig: { type: String, default: '' }, // Designation / Recruitment Level
    exam_name: { type: String, default: '' },
    conducting_authority: { type: String, default: '' },
    official_website: { type: String, default: '' },
    final_merit: { type: String, default: '' },
    total_tiers: { type: String, default: '' },

    // 4 Distinct Rich Text Editors
    description: { type: String, default: '' }, // Editor 1: Syllabus Overview / Description
    exam_pattern: { type: String, default: '' }, // Editor 2: Exam Pattern & Marking Scheme
    selection_process: { type: String, default: '' }, // Editor 3: Selection Process & Stages
    detailed_syllabus: { type: String, default: '' }, // Editor 4: Subject-wise Detailed Syllabus

    // Structured Overview Table (Particulars & Details)
    overview_table: [
      {
        particular: { type: String, default: '' },
        details: { type: String, default: '' },
        is_link: { type: Boolean, default: false },
        link_url: { type: String, default: '' },
      },
    ],

    // Download Syllabus Call-To-Action Box (Dark themed banner)
    download_box: {
      enabled: { type: Boolean, default: true },
      title: { type: String, default: 'Direct Download Syllabus' },
      subtitle: {
        type: String,
        default: 'Click the button below to visit the official website and download your syllabus.',
      },
      button_text: { type: String, default: 'Download Syllabus' },
      button_url: { type: String, default: '' },
      file_size: { type: String, default: '' },
    },

    // Relatable Links (Previous year papers, admit cards, notifications, mock tests)
    relatable_links: [
      {
        title: { type: String, default: '' },
        url: { type: String, default: '' },
        is_external: { type: Boolean, default: false },
      },
    ],

    // FAQs
    faqs: [
      {
        question: { type: String, default: '' },
        answer: { type: String, default: '' },
      },
    ],

    // References & Relationships
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    user_id: { type: Number, default: 0 },
    editor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    editor_id: { type: Number, default: 0 },
    featured_media: { type: mongoose.Schema.Types.ObjectId, ref: 'Media' },
    media_id: { type: Number, default: 0 },
    image: { type: String, default: '' },

    country: { type: mongoose.Schema.Types.ObjectId, ref: 'Country' },
    country_id: { type: Number, default: 0 },
    state: { type: mongoose.Schema.Types.ObjectId, ref: 'State' },
    state_id: { type: Number, default: 0 },
    department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department' },
    department_id: { type: Number, default: 0 },

    // SEO Metadata
    metadata: {
      m_title: { type: String, default: '' },
      m_desc: { type: String, default: '' },
      m_keys: { type: String, default: '' },
      canonical: { type: String, default: '' },
      robots: { type: mongoose.Schema.Types.Mixed, default: 1 },
      schema: { type: String, default: '' },
    },
    meta_id: { type: Number, default: 0 },

    created_at: { type: String, index: true },
    updated_at: { type: String },
  },
  {
    timestamps: true,
    strict: false,
  }
);

syllabusSchema.pre('save', function (next) {
  const now = new Date();
  const dateStr = now.toISOString().replace('T', ' ').slice(0, 19);
  if (!this.created_at) {
    this.created_at = this.createdAt && !isNaN(new Date(this.createdAt).getTime())
      ? new Date(this.createdAt).toISOString().replace('T', ' ').slice(0, 19)
      : dateStr;
  }
  if (!this.createdAt || isNaN(new Date(this.createdAt).getTime())) {
    this.createdAt = this.created_at && !isNaN(new Date(this.created_at).getTime())
      ? new Date(this.created_at)
      : now;
  }
  this.updated_at = dateStr;
  this.updatedAt = now;
  next();
});

syllabusSchema.index({ createdAt: -1, created_at: -1, _id: -1 });
syllabusSchema.index({ slug: 1, status: 1 });

const Syllabus = mongoose.models.Syllabus || mongoose.model('Syllabus', syllabusSchema);

export default Syllabus;

