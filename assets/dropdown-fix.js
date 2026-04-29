// Dropdown fix for fixed navigation - CLONE ELEMENT VERSION
console.log('DROPDOWN FIX SCRIPT LOADING - CLONE VERSION');

document.addEventListener('DOMContentLoaded', function() {
  console.log('DOM loaded, setting up dropdown fix...');
  
  // Store original submenus to restore later
  const originalSubmenus = new WeakMap();
  
  // Simple hover handler
  function handleMouseEnter(e) {
    console.log('Mouse entered dropdown element');
    const dropdown = e.currentTarget.closest('.pmi-nav-dropdown');
    if (!dropdown) {
      console.log('No dropdown found');
      return;
    }
    
    console.log('Dropdown found, looking for submenu...');
    let submenu = dropdown.querySelector('.pmi-submenu');
    if (!submenu) {
      console.log('No submenu found');
      return;
    }
    
    console.log('Submenu found, cloning element...');
    
    // Store original if not already stored
    if (!originalSubmenus.has(submenu)) {
      originalSubmenus.set(submenu, submenu.cloneNode(true));
    }
    
    const parent = submenu.parentElement;
    if (!parent) {
      console.log('No parent found for submenu');
      return;
    }
    
    // Clone and replace
    const clone = submenu.cloneNode(true);
    parent.removeChild(submenu);
    parent.appendChild(clone);
    
    // Update reference
    submenu = clone;
    
    console.log('Submenu cloned, setting inline styles...');
    submenu.style.opacity = '1';
    submenu.style.visibility = 'visible';
    submenu.style.transform = 'translateY(0)';
    submenu.style.zIndex = '2147483647';
    
    console.log('Inline styles set on cloned element');
    
    // Store reference to cloned element
    dropdown.__currentSubmenu = submenu;
  }
  
  function handleMouseLeave(e) {
    console.log('Mouse left dropdown element');
    const dropdown = e.currentTarget.closest('.pmi-nav-dropdown');
    if (!dropdown) return;
    
    const submenu = dropdown.__currentSubmenu || dropdown.querySelector('.pmi-submenu');
    if (!submenu) return;
    
    console.log('Restoring original submenu...');
    
    // Restore original if we have it
    const original = originalSubmenus.get(submenu);
    if (original) {
      const parent = submenu.parentElement;
      if (parent) {
        parent.removeChild(submenu);
        parent.appendChild(original.cloneNode(true));
      }
    } else {
      // Just hide it
      submenu.style.opacity = '';
      submenu.style.visibility = '';
      submenu.style.transform = '';
      submenu.style.zIndex = '';
    }
    
    delete dropdown.__currentSubmenu;
  }
  
  // Set up event listeners
  console.log('Setting up event listeners...');
  const dropdowns = document.querySelectorAll('.pmi-nav-dropdown');
  console.log('Found', dropdowns.length, 'dropdowns');
  
  dropdowns.forEach((dropdown, index) => {
    console.log('Setting up dropdown', index + 1);
    dropdown.addEventListener('mouseenter', handleMouseEnter);
    dropdown.addEventListener('mouseleave', handleMouseLeave);
    
    // Also handle the link inside
    const link = dropdown.querySelector('.pmi-nav-link');
    if (link) {
      link.addEventListener('mouseenter', handleMouseEnter);
      link.addEventListener('mouseleave', handleMouseLeave);
    }
  });
  
  console.log('Dropdown fix setup complete');
});