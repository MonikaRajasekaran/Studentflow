import Notiflix from 'notiflix';

// Configure Notiflix defaults - ONLY on client side to avoid prerender errors
if (typeof window !== 'undefined') {
  Notiflix.Notify.init({
    width: '380px',
    position: 'right-top',
    distance: '10px',
    opacity: 1,
    borderRadius: '10px',
    rtl: false,
    timeout: 5000,
    messageMaxLength: 110,
    backOverlay: false,
    clickToClose: true,
    pauseOnHover: true,
  });

  Notiflix.Confirm.init({
    titleFontSize: '16px',
    okButtonBackground: '#3b82f6',
    cancelButtonBackground: '#ef4444',
  });

  Notiflix.Loading.init({
    svgSize: '80px',
    svgStroke: '#3b82f6',
    messageID: 'notiflix-loading',
    messageFontSize: '16px',
    messageMaxLength: 34,
    customSvgUrl: null,
    customSvgCode: null,
    className: 'notiflix-loading',
  });
}

/**
 * Success notification
 * @param {string} message - Success message
 * @param {number} timeout - Display timeout in ms
 */
export const notifySuccess = (message, timeout = 5000) => {
  Notiflix.Notify.success(message, { timeout });
};

/**
 * Error notification
 * @param {string} message - Error message
 * @param {number} timeout - Display timeout in ms
 */
export const notifyError = (message, timeout = 5000) => {
  Notiflix.Notify.failure(message, { timeout });
};

/**
 * Warning notification
 * @param {string} message - Warning message
 * @param {number} timeout - Display timeout in ms
 */
export const notifyWarning = (message, timeout = 5000) => {
  Notiflix.Notify.warning(message, { timeout });
};

/**
 * Info notification
 * @param {string} message - Info message
 * @param {number} timeout - Display timeout in ms
 */
export const notifyInfo = (message, timeout = 5000) => {
  Notiflix.Notify.info(message, { timeout });
};

/**
 * Show loading indicator
 * @param {string} message - Loading message
 */
export const showLoading = (message = 'Getting everything ready...') => {
  Notiflix.Loading.standard(message);
};

/**
 * Hide loading indicator
 */
export const hideLoading = () => {
  Notiflix.Loading.remove();
};

/**
 * Confirm dialog
 * @param {string} title - Confirmation title
 * @param {string} message - Confirmation message
 * @param {Function} onConfirm - Callback for confirm button
 * @param {Function} onCancel - Callback for cancel button
 */
export const confirmAction = (title, message, onConfirm, onCancel = null) => {
  Notiflix.Confirm.show(
    title,
    message,
    'Confirm',
    'Cancel',
    onConfirm,
    onCancel || (() => {})
  );
};

/**
 * Handle API errors with consistent notification
 * @param {Error} error - The error object
 * @param {string} defaultMessage - Default message if error.message is not available
 */
export const handleApiError = (error, defaultMessage = 'An error occurred') => {
  const message = error?.message || error?.toString() || defaultMessage;
  notifyError(message);
  
  // Log in development only
  if (process.env.NEXT_PUBLIC_APP_ENV === 'development') {
    console.error('[API Error]', error);
  }
};

/**
 * Perform an async action with loading state
 * @param {Promise} promise - The async action
 * @param {string} loadingMessage - Loading message
 * @param {string} successMessage - Success message
 * @param {string} errorMessage - Error message
 * @returns {Promise} Promise that resolves with the result
 */
export const performAsyncAction = async (
  promise,
  loadingMessage = 'Saving your progress...',
  successMessage = 'Done!',
  errorMessage = 'Failed. Please try again.'
) => {
  try {
    showLoading(loadingMessage);
    const result = await promise;
    hideLoading();
    notifySuccess(successMessage);
    return result;
  } catch (error) {
    hideLoading();
    handleApiError(error, errorMessage);
    throw error;
  }
};
