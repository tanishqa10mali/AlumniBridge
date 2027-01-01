const { distance } = require('fastest-levenshtein');
const { StudentUser, AlumniUser, PendingAlumniRequest } = require('../../models');

const DEPARTMENT_NAME_TO_CODE = {
    'cse': 'CSE', 'computer science and engineering': 'CSE',
    'csit': 'CSIT', 'computer science and information technology': 'CSIT',
    'cse (ai and ml)': 'CSE (AI & ML)',
    'e and tc': 'E&TC', 'electronics and telecommunication engineering': 'E&TC',
    'mechanical': 'Mechanical', 'mechanical engineering': 'Mechanical',
    'mechatronics': 'Mechatronics', 'mechatronics engineering': 'Mechatronics',
    'electrical': 'Electrical', 'electrical engineering': 'Electrical',
    'robotics': 'Robotics', 'robotics and automation engineering': 'Robotics',
    'civil': 'Civil', 'civil engineering': 'Civil',
};

function norm(str) {
    return String(str || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function normDept(raw) {
    if (!raw) return '';
    const key = String(raw).trim().toLowerCase().replace(/&/g, 'and').replace(/\s+/g, ' ');
    return norm(DEPARTMENT_NAME_TO_CODE[key] || raw);
}

/**
 * Verifies an alumni registration against the StudentUser master records
 * (uploaded via Excel/CSV by the Department Admin).
 */
async function runVerificationAgent({ fullName, email, prn, department, batchYear }) {
    const cleanPrn = String(prn || '').trim();
    const cleanEmail = String(email || '').trim().toLowerCase();

    if (!cleanPrn || !fullName || !cleanEmail || !department || !batchYear) {
        return {
            verified: false,
            type: 'MISSING_FIELDS',
            message: 'Please fill in Full Name, Email, PRN, Department, and Batch Year.',
        };
    }

    // Check if already registered as an official Alumni
    const existingAlumni = await AlumniUser.findOne({ email: cleanEmail }).lean();
    if (existingAlumni) {
        return {
            verified: false,
            type: 'ALREADY_REGISTERED',
            message: 'An alumni account with this email already exists. Please log in.',
        };
    }

    // Match against the Department Admin's uploaded master record (StudentUser)
    const record = await StudentUser.findOne({ prn: cleanPrn }).lean();
    if (!record) {
        return {
            verified: false,
            type: 'NOT_FOUND',
            message: 'PRN not found in our uploaded records. You can request manual Admin approval.',
        };
    }

    const mismatches = [];
    const warnings = [];

    // 1. Check Full Name (exact vs typo like "Priyaa" vs "Priya")
    const nameDist = distance(norm(fullName), norm(record.full_name));
    if (nameDist === 0) {
        // Exact match
    } else if (nameDist <= 2) {
        warnings.push({
            field: 'fullName',
            message: `Your name looks slightly different. Did you mean "${record.full_name}"?`,
        });
    } else {
        mismatches.push({
            field: 'fullName',
            message: 'Full name is not matching our records. Please enter your exact full name.',
        });
    }

    // 2. Check Department
    if (normDept(department) !== normDept(record.department)) {
        mismatches.push({
            field: 'department',
            message: `Department is not matching. Please apply the correct department.`,
        });
    }

    // 3. Check Batch / Graduation Year
    if (record.graduation_year && Number(batchYear) !== Number(record.graduation_year)) {
        mismatches.push({
            field: 'batchYear',
            message: `Batch year is not matching. Please apply the correct year.`,
        });
    }

    // Case A: Everything matches!
    if (mismatches.length === 0 && warnings.length === 0) {
        return {
            verified: true,
            email: cleanEmail,
            fullName: record.full_name,
            department: record.department,
            batchYear: record.graduation_year || Number(batchYear),
            message: 'Verification successful! Please set your password to complete registration.',
        };
    }

    // Case B: Minor name typo only -> Pop-up suggestion
    if (mismatches.length === 0 && warnings.length > 0) {
        return {
            verified: false,
            type: 'TYPO_DETECTED',
            warnings,
            suggestedName: record.full_name,
            message: warnings[0].message,
        };
    }

    // Case C: Hard mismatch (wrong year, wrong department, or wrong name)
    return {
        verified: false,
        type: 'MISMATCH',
        mismatches,
        warnings,
        message: mismatches.map(m => m.message).join(' '),
    };
}

module.exports = { runVerificationAgent };