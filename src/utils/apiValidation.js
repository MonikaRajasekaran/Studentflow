import { NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/library/firebaseAdmin';
import { debugLog } from '@/utils/debugLog';

/**
 * Validate and extract JWT token from Authorization header
 * @param {Request} req - Next.js request object
 * @returns {string} - The JWT token or throws error
 */
export async function validateAuthHeader(req) {
  const authHeader = req.headers.get('Authorization');
  
  if (!authHeader?.startsWith('Bearer ')) {
    throw {
      status: 401,
      message: 'Missing or invalid Authorization header',
    };
  }

  const idToken = authHeader.split('Bearer ')[1];
  
  if (!idToken || idToken.trim() === '') {
    throw {
      status: 401,
      message: 'Invalid token format',
    };
  }

  return idToken;
}

/**
 * Verify JWT token and get user data
 * @param {string} idToken - The JWT token
 * @returns {Object} - User data from Firebase Auth
 */
export async function verifyTokenAndGetUser(idToken) {
  try {
    const decodedToken = await adminAuth.verifyIdToken(idToken);
    return decodedToken;
  } catch (error) {
    debugLog.error('Token Verification', error);
    throw {
      status: 401,
      message: 'Invalid or expired token',
    };
  }
}

/**
 * Get user document from Firestore with caching
 * @param {string} uid - User UID
 * @returns {Object} - User document data
 */
export async function getUserDocument(uid) {
  try {
    const userSnap = await adminDb.collection('users').doc(uid).get();
    
    if (!userSnap.exists()) {
      throw new Error('User document not found');
    }
    
    return userSnap.data();
  } catch (error) {
    debugLog.error('Get User Document', error);
    throw {
      status: 404,
      message: 'User not found',
    };
  }
}

/**
 * Check if user has required role
 * @param {Object} userData - User data from Firestore
 * @param {string|string[]} requiredRole - Required role(s)
 * @returns {boolean} - Whether user has required role
 */
export function hasRequiredRole(userData, requiredRole) {
  const userRole = userData?.role;
  
  if (Array.isArray(requiredRole)) {
    return requiredRole.includes(userRole);
  }
  
  return userRole === requiredRole;
}

/**
 * Check if user belongs to organization (multi-tenancy check)
 * @param {Object} userData - User data from Firestore
 * @param {string} targetOrgId - Target organization ID
 * @returns {boolean} - Whether user belongs to organization
 */
export function belongsToOrganization(userData, targetOrgId) {
  return userData?.orgId === targetOrgId;
}

/**
 * Validate request body
 * @param {Request} req - Next.js request object
 * @param {Object} schema - Validation schema { fieldName: 'type|required' }
 * @returns {Object} - Parsed and validated body
 */
export async function validateRequestBody(req, schema = {}) {
  try {
    const body = await req.json();
    
    // Validate required fields
    for (const [field, rules] of Object.entries(schema)) {
      const ruleArray = rules.split('|');
      
      if (ruleArray.includes('required') && (body[field] === undefined || body[field] === null || body[field] === '')) {
        throw new Error(`Missing required field: ${field}`);
      }
    }
    
    return body;
  } catch (error) {
    throw {
      status: 400,
      message: error.message || 'Invalid request body',
    };
  }
}

/**
 * Standard error response handler
 * @param {Error|Object} error - The error object
 * @returns {NextResponse} - Formatted error response
 */
export function handleApiError(error) {
  try {
    const status = error?.status || (error?.code && typeof error.code === 'number' ? error.code : 500) || 500;
    const message = error?.message || 'Internal server error';
    
    debugLog.error('API Error', { status, message, error });
    
    return NextResponse.json(
      {
        error: message,
        ...(process.env.NEXT_PUBLIC_APP_ENV === 'development' && { 
          details: error ? (error.stack || error.toString() || String(error)) : 'Unknown error' 
        }),
      },
      { status: (Number.isInteger(status) && status >= 100 && status < 600) ? status : 500 }
    );
  } catch (serializationError) {
    console.error("CRITICAL: Error in handleApiError", serializationError);
    return new Response(JSON.stringify({ error: "Multiple internal server errors" }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

/**
 * Success response handler
 * @param {Object} data - Response data
 * @param {number} status - HTTP status code (default: 200)
 * @returns {NextResponse} - Formatted success response
 */
export function handleApiSuccess(data, status = 200) {
  return NextResponse.json(data, { status });
}

/**
 * Complete API authentication and authorization flow
 * @param {Request} req - Next.js request object
 * @param {string|string[]} requiredRole - Required role(s)
 * @returns {Object} - { decodedToken, userData }
 */
export async function authenticateRequest(req, requiredRole = ['ADMIN']) {
  try {
    // 1. Validate header
    const idToken = await validateAuthHeader(req);
    
    // 2. Verify token
    const decodedToken = await verifyTokenAndGetUser(idToken);
    
    // 3. Get user document (with fallback to claims)
    let userData;
    try {
      userData = await getUserDocument(decodedToken.uid);
    } catch (error) {
      // If document is missing but token has role/orgId claims, use them as fallback
      if (decodedToken.role) {
        debugLog.info('Using custom claims fallback for missing user document', { uid: decodedToken.uid });
        userData = {
          uid: decodedToken.uid,
          role: decodedToken.role,
          orgId: decodedToken.orgId || null,
          email: decodedToken.email || null,
          name: decodedToken.name || 'System User',
          isSynthetic: true
        };
      } else {
        // No claims and no document = genuinely not found
        throw error;
      }
    }
    
    // 4. Check role
    if (!hasRequiredRole(userData, requiredRole)) {
      throw {
        status: 403,
        message: `Access Denied: ${Array.isArray(requiredRole) ? requiredRole.join(' or ') : requiredRole} privileges required`,
      };
    }
    
    return { decodedToken, userData };
  } catch (error) {
    throw error;
  }
}

/**
 * Middleware for API route protection
 * Usage: await protectedApiRoute(req, handler, 'ADMIN')
 */
export async function protectedApiRoute(req, handler, requiredRole = ['ADMIN']) {
  try {
    const auth = await authenticateRequest(req, requiredRole);
    return await handler(req, auth);
  } catch (error) {
    return handleApiError(error);
  }
}
