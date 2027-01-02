const mongoose = require('mongoose');

const pendingAlumniRequestSchema = new mongoose.Schema(
    {
        full_name: { type: String, required: true, trim: true },
        email: { type: String, required: true, unique: true, lowercase: true, trim: true },
        batch_year: { type: Number, required: true },
        department: { type: String, required: true, trim: true },
    },
    { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);

const alumniUserSchema = new mongoose.Schema(
    {
        full_name: { type: String, required: true, trim: true },
        username: { type: String, required: true, unique: true, trim: true },
        email: { type: String, required: true, unique: true, lowercase: true, trim: true },
        password_hash: { type: String, required: true },
        department: { type: String, required: true, trim: true },
        batch_year: { type: Number, required: true },
        native_place: { type: String, default: null },
        current_company: { type: String, default: null },
        past_company: { type: String, default: null },
        job_title: { type: String, default: null },
        job_field: { type: String, default: null },
        experience_years: { type: Number, default: null },
        expertise: { type: String, default: null },
        skills: { type: String, default: null },
        interests: { type: String, default: null },
        mentor_opt_in: { type: Boolean, default: false },
        location: { type: String, default: null },
        linkedin_url: { type: String, default: null },
        phone_number: { type: String, default: null },
        profile_picture_url: { type: String, default: null },
        is_first_login: { type: Boolean, default: true },
        is_active: { type: Boolean, default: true },
        registration_status: { type: String, default: null },
    },
    { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);

const studentUserSchema = new mongoose.Schema(
    {
        prn: { type: String, required: true, unique: true, trim: true },
        full_name: { type: String, required: true, trim: true },
        phone_number: { type: String, default: '' },
        department: { type: String, required: true, trim: true },
        email: { type: String, required: true, unique: true, lowercase: true, trim: true },
        graduation_year: { type: Number, default: null },
        headline: { type: String, default: null },
        skills: { type: String, default: null },
        password_hash: { type: String, required: true },
        is_active: { type: Boolean, default: true },
    },
    { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);

const facultyUserSchema = new mongoose.Schema(
    {
        prn: { type: String, required: true, unique: true, trim: true },
        full_name: { type: String, required: true, trim: true },
        phone_number: { type: String, default: '' },
        department: { type: String, required: true, trim: true },
        email: { type: String, required: true, unique: true, lowercase: true, trim: true },
        qualifications: { type: String, default: null },
        password_hash: { type: String, required: true },
    },
    { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);

const adminUserSchema = new mongoose.Schema(
    {
        admin_username: { type: String, required: true, unique: true, trim: true },
        full_name: { type: String, default: '' },
        email: { type: String, required: true, unique: true, lowercase: true, trim: true },
        contact_number: { type: String, default: '' },
        password_hash: { type: String, required: true },
        role: { type: String, enum: ['Main Admin', 'Department Admin'], required: true },
        department: { type: String, default: null },
    },
    { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);

const deptAdminHistorySchema = new mongoose.Schema(
    {
        original_admin_id: { type: String, required: true },
        full_name: { type: String, default: '' },
        email: { type: String, required: true },
        department: { type: String, default: null },
        removed_by_admin_id: { type: String, required: true },
        removed_at: { type: Date, default: Date.now },
    }
);

const messageSchema = new mongoose.Schema(
    {
        sender_email: { type: String, required: true, lowercase: true, trim: true, index: true },
        receiver_email: { type: String, required: true, lowercase: true, trim: true, index: true },
                message_text: { type: String, default: '' },
        attachment: {
            stored_name: String,
            original_name: String,
            mime_type: String,
        },
        is_read: { type: Boolean, default: false },
    },
    { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);

const eventSchema = new mongoose.Schema(
    {
        title: { type: String, required: true, trim: true },
        description: { type: String, default: null },
        event_date: { type: String, required: true }, // YYYY-MM-DD
        location: { type: String, required: true, trim: true },
        event_type: { type: String, required: true },
        apply_link: { type: String, default: null },
        posted_by_role: { type: String, enum: ['Admin', 'Alumni', 'Student', 'Faculty'], required: true },
        posted_by_name: { type: String, default: null },
        posted_by_admin_id: { type: mongoose.Schema.Types.ObjectId, ref: 'AdminUser', default: null },
        posted_by_alumni_id: { type: mongoose.Schema.Types.ObjectId, ref: 'AlumniUser', default: null },
        target_role: { type: String, default: 'All' },
        target_department: { type: String, default: null },
        target_year: { type: Number, default: null },
        target_location: { type: String, default: null },
        target_job_field: { type: String, default: null },
    },
    { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);

const dismissedEventAlertSchema = new mongoose.Schema(
    {
        event_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
        user_email: { type: String, required: true, lowercase: true, trim: true },
    },
    { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);
dismissedEventAlertSchema.index({ event_id: 1, user_email: 1 }, { unique: true });
const aiActivityLogSchema = new mongoose.Schema(
    {
        agent_name: { type: String, required: true, index: true },
        actor_id: { type: String, required: true },
        actor_role: { type: String, required: true },
        action: { type: String, required: true },
        status: { type: String, enum: ['ok', 'blocked', 'error'], required: true },
        meta: { type: mongoose.Schema.Types.Mixed, default: {} },
    },
    { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);
module.exports = {
    PendingAlumniRequest: mongoose.model('PendingAlumniRequest', pendingAlumniRequestSchema, 'pending_alumni_requests'),
    AlumniUser: mongoose.model('AlumniUser', alumniUserSchema, 'alumni_users'),
    StudentUser: mongoose.model('StudentUser', studentUserSchema, 'student_users'),
    FacultyUser: mongoose.model('FacultyUser', facultyUserSchema, 'faculty_users'),
    AdminUser: mongoose.model('AdminUser', adminUserSchema, 'admin_users'),
    DeptAdminHistory: mongoose.model('DeptAdminHistory', deptAdminHistorySchema, 'dept_admin_history'),
    Message: mongoose.model('Message', messageSchema, 'messages'),
    Event: mongoose.model('Event', eventSchema, 'events'),
    DismissedEventAlert: mongoose.model('DismissedEventAlert', dismissedEventAlertSchema, 'dismissed_event_alerts'),
    AiActivityLog: mongoose.model('AiActivityLog', aiActivityLogSchema, 'ai_activity_logs'),
};