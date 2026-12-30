function createAgentResult({
    status = 'ok',
    data = null,
    reasons = [],
    requiresApproval = true,
    auditMeta = {},
}) {
    return {
        status,
        data,
        reasons,
        requiresApproval,
        auditMeta,
    };
}

module.exports = { createAgentResult };