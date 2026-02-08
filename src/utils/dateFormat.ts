/**
 * Format the current date in a consistent way
 * @param format Optional date format (default: basic format)
 * @returns Formatted date string
 */
export const formatDate = (format: string = 'default'): string => {
  const now = new Date();
  
  switch (format) {
    case 'time':
      return now.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      });
    
    case 'date':
      return now.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
      
    case 'full':
      return now.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      });
      
    case 'default':
    default:
      return now.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      });
  }
}; 