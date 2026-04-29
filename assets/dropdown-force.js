// DROPDOWN FORCE - JavaScript solution for dropdown visibility when navigation is fixed
// This is a nuclear option that forces dropdowns to show when hovered

document.addEventListener('DOMContentLoaded', function() {
  console.log('[Dropdown Force] Initializing...');
  
  // Wait a bit for the page to settle
  setTimeout(() => {
    initDropdownForce();
  }, 100);
});

function initDropdownForce() {
  const dropdowns = document.querySelectorAll('.pmi-nav-dropdown');
  console.log(`[Dropdown Force] Found ${dropdowns.length} dropdowns`);
  
  dropdowns.forEach(dropdown => {
    const submenu = dropdown.querySelector('.pmi-submenu');
    if (!submenu) return;
    
    // Add event listeners
    dropdown.addEventListener('mouseenter', function() {
      console.log('[Dropdown Force] Mouse enter on dropdown');
      forceDropdownVisible(submenu);
    });
    
    dropdown.addEventListener('mouseleave', function() {
      console.log('[Dropdown Force] Mouse leave from dropdown');
      // Don't force hide - let CSS handle it
    });
    
    // Also handle focus for accessibility
    dropdown.addEventListener('focusin', function() {
      console.log('[Dropdown Force] Focus in on dropdown');
      forceDropdownVisible(submenu);
    });
    
    dropdown.addEventListener('focusout', function() {
      console.log('[Dropdown Force] Focus out from dropdown');
      // Don't force hide
    });
  });
  
  console.log('[Dropdown Force] Event listeners added');
}

function forceDropdownVisible(submenu) {
  if (!submenu) return;
  
  console.log('[Dropdown Force] Forcing submenu visible');
  
  // FIRST: Clear any existing inline styles
  submenu.style.cssText = '';
  
  // Use setProperty with important flag
  submenu.style.setProperty('opacity', '1', 'important');
  submenu.style.setProperty('visibility', 'visible', 'important');
  submenu.style.setProperty('transform', 'translateY(0)', 'important');
  submenu.style.setProperty('display', 'block', 'important');
  submenu.style.setProperty('z-index', '2147483647', 'important');
  submenu.style.setProperty('contain', 'none', 'important');
  
  // Also check if parent header is fixed
  const header = submenu.closest('.pmi-header-main');
  if (header && header.classList.contains('pmi-header-scrolled')) {
    console.log('[Dropdown Force] Header is in fixed/scrolled state');
    
    // Clear header styles first
    header.style.cssText = '';
    
    // Try to disable containment on header
    header.style.setProperty('contain', 'none', 'important');
    header.style.setProperty('isolation', 'auto', 'important');
    header.style.setProperty('will-change', 'auto', 'important');
  }
  
  // Force a reflow to ensure styles apply
  submenu.offsetHeight;
  
  // Verify
  const computed = window.getComputedStyle(submenu);
  console.log('[Dropdown Force] Submenu computed styles:', {
    opacity: computed.opacity,
    visibility: computed.visibility,
    transform: computed.transform,
    display: computed.display,
    zIndex: computed.zIndex,
    contain: computed.contain
  });
}