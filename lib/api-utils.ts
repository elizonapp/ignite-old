/**
 * Utility functions for API routes
 */

/**
 * Extracts the ID parameter from a Next.js dynamic route URL
 * @param request - The NextRequest object
 * @param paramName - The name of the parameter (default: 'id')
 * @returns The extracted ID
 */
export function extractIdFromUrl(request: Request, paramName: string = 'id'): string {
  const url = new URL(request.url);
  const pathParts = url.pathname.split('/');
  
  // Find the parameter name in the path and return the next segment
  const paramIndex = pathParts.findIndex(part => part === `[${paramName}]`);
  if (paramIndex !== -1 && paramIndex + 1 < pathParts.length) {
    return pathParts[paramIndex + 1];
  }
  
  throw new Error(`Could not extract ${paramName} from URL: ${url.pathname}`);
}

/**
 * Extracts multiple parameters from a Next.js dynamic route URL
 * @param request - The NextRequest object
 * @param paramNames - Array of parameter names to extract
 * @returns Object with extracted parameters
 */
export function extractParamsFromUrl(request: Request, paramNames: string[]): Record<string, string> {
  const url = new URL(request.url);
  const pathParts = url.pathname.split('/');
  const result: Record<string, string> = {};
  
  for (const paramName of paramNames) {
    const paramIndex = pathParts.findIndex(part => part === `[${paramName}]`);
    if (paramIndex !== -1 && paramIndex + 1 < pathParts.length) {
      result[paramName] = pathParts[paramIndex + 1];
    }
  }
  
  return result;
}
