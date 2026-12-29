export function extractYupErrors(err) {
    const fieldErrors = {};
    if (err?.inner && Array.isArray(err.inner) && err.inner.length > 0) {
        for (const item of err.inner) {
            if (item.path && !fieldErrors[item.path]) {
                fieldErrors[item.path] = item.message;
            }
        }
        return fieldErrors;
    }
    if (err?.path && err?.message) {
        fieldErrors[err.path] = err.message;
    }
    return fieldErrors;
}
