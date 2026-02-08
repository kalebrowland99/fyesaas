(function() {
  // Get all the form container divs
  const containers = document.querySelectorAll('div[class^="gb-p-"]');
  
  containers.forEach(container => {
    // Extract the form ID from the class name
    const className = container.className;
    const formId = className.replace('gb-p-', '');
    
    // Get the data-id attribute from script tag if it exists
    const scriptDataId = document.querySelector(`script[data-id="${formId}"]`);
    
    if (formId || (scriptDataId && scriptDataId.getAttribute('data-id'))) {
      const id = formId || scriptDataId.getAttribute('data-id');
      
      // Create iframe
      const iframe = document.createElement('iframe');
      
      // Set iframe attributes
      const currentDomain = new URL(document.currentScript.src).origin;
      iframe.src = `${currentDomain}/public/${id}`;
      iframe.style.width = '100%';
      iframe.style.height = '500px';
      iframe.style.border = 'none';
      iframe.style.borderRadius = '8px';
      iframe.style.overflow = 'hidden';
      iframe.setAttribute('title', 'Lead Form');
      iframe.setAttribute('allowtransparency', 'true');
      
      // Handle iframe resizing based on content
      iframe.onload = function() {
        // Send message to iframe to get its height
        function handleResize() {
          iframe.contentWindow.postMessage('getHeight', '*');
        }
        
        // Listen for messages from the iframe
        window.addEventListener('message', function(event) {
          if (event.origin === currentDomain) {
            if (event.data && typeof event.data === 'object' && event.data.height) {
              // Update iframe height
              iframe.style.height = event.data.height + 'px';
            }
          }
        });
        
        // Initial resize
        handleResize();
        
        // Resize on window resize
        window.addEventListener('resize', handleResize);
      };
      
      // Add iframe to container
      container.appendChild(iframe);
    }
  });
})(); 