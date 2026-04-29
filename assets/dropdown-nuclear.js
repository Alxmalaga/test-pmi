// DROPDOWN NUCLEAR - Complete rewrite of dropdown behavior for fixed navigation
// When navigation is fixed, we clone submenus and position them absolutely

// ============================================================
// STICKY NAVIGATION FUNCTION
// ============================================================
function initStickyNav() {
  console.log('[Sticky Nav] Initializing...');
  
  const headerMain = document.querySelector('.pmi-header-main');
  const middleBar = document.querySelector('.pmi-middle-bar');
  const body = document.body;
  
  if (!headerMain || !middleBar) return;
  
  let lastScrollY = window.scrollY;
  let ticking = false;
  let isScrolled = false;
  
  function updateStickyNav() {
    const scrollY = window.scrollY;
    const middleBarBottom = middleBar.offsetTop + middleBar.offsetHeight;
    const threshold = 24; // Hysteresis threshold to prevent jitter
    
    if (scrollY > middleBarBottom - threshold) {
      if (!isScrolled) {
        // Add scrolled class
        headerMain.classList.add('pmi-header-scrolled');
        body.classList.add('pmi-nav-is-fixed');
        isScrolled = true;
        console.log('[Sticky Nav] Header is now fixed');
      }
    } else if (scrollY < middleBarBottom - threshold * 2) {
      if (isScrolled) {
        // Remove scrolled class
        headerMain.classList.remove('pmi-header-scrolled');
        body.classList.remove('pmi-nav-is-fixed');
        isScrolled = false;
        console.log('[Sticky Nav] Header is no longer fixed');
      }
    }
    
    lastScrollY = scrollY;
    ticking = false;
  }
  
  function onScroll() {
    if (!ticking) {
      window.requestAnimationFrame(updateStickyNav);
      ticking = true;
    }
  }
  
  // Initial check
  updateStickyNav();
  
  // Listen for scroll
  window.addEventListener('scroll', onScroll, { passive: true });
}

// ============================================================
// DROPDOWN NUCLEAR FUNCTIONS
// ============================================================
document.addEventListener('DOMContentLoaded', function() {
  console.log('[Dropdown Nuclear] Initializing...');
  
  // Initialize sticky navigation
  initStickyNav();
  
  // Wait for page to settle
  setTimeout(() => {
    initNuclearDropdowns();
    
    // Also watch for scroll to handle fixed state
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll(); // Initial check
  }, 100);
});

let isHeaderFixed = false;
let clonedDropdowns = new Map(); // Map from original dropdown to cloned version
let activeDropdown = null; // Track which dropdown is currently active

function initNuclearDropdowns() {
  const dropdowns = document.querySelectorAll('.pmi-nav-dropdown');
  console.log(`[Dropdown Nuclear] Found ${dropdowns.length} dropdowns`);
  
  dropdowns.forEach(dropdown => {
    const submenu = dropdown.querySelector('.pmi-submenu');
    if (!submenu) return;
    
    // Store original
    dropdown._originalSubmenu = submenu;
    
    // Add event listeners
    dropdown.addEventListener('mouseenter', function(e) {
      handleDropdownHover(this, true);
    });
    
    dropdown.addEventListener('mouseleave', function(e) {
      // Don't hide immediately - check if mouse moved to cloned submenu
      setTimeout(() => {
        if (activeDropdown !== this) {
          handleDropdownHover(this, false);
        }
      }, 100);
    });
    
    // Also handle focus
    dropdown.addEventListener('focusin', function() {
      handleDropdownHover(this, true);
    });
    
    dropdown.addEventListener('focusout', function() {
      handleDropdownHover(this, false);
    });
  });
}

function handleScroll() {
  const header = document.querySelector('.pmi-header-main');
  const wasFixed = isHeaderFixed;
  isHeaderFixed = header && header.classList.contains('pmi-header-scrolled');
  
  if (isHeaderFixed !== wasFixed) {
    console.log(`[Dropdown Nuclear] Header fixed state changed: ${wasFixed} -> ${isHeaderFixed}`);
    
    if (isHeaderFixed) {
      // Header just became fixed - prepare for nuclear option
      prepareNuclearDropdowns();
    } else {
      // Header no longer fixed - cleanup
      cleanupNuclearDropdowns();
    }
  }
}

function prepareNuclearDropdowns() {
  console.log('[Dropdown Nuclear] Preparing nuclear dropdowns for fixed header');
  
  // Hide all original submenus
  document.querySelectorAll('.pmi-submenu').forEach(submenu => {
    submenu.style.display = 'none';
  });
}

function cleanupNuclearDropdowns() {
  console.log('[Dropdown Nuclear] Cleaning up nuclear dropdowns');
  
  // Show all original submenus
  document.querySelectorAll('.pmi-submenu').forEach(submenu => {
    submenu.style.display = '';
  });
  
  // Remove all cloned dropdowns and clear timeouts
  clonedDropdowns.forEach((cloned, original) => {
    // Clear any pending timeout
    if (cloned._hideTimeout) {
      clearTimeout(cloned._hideTimeout);
      cloned._hideTimeout = null;
    }
    
    if (cloned.parentNode) {
      cloned.parentNode.removeChild(cloned);
    }
  });
  clonedDropdowns.clear();
}

function handleDropdownHover(dropdown, isHovering) {
  if (!isHeaderFixed) {
    // Normal behavior when header is not fixed
    const submenu = dropdown._originalSubmenu;
    if (submenu) {
      submenu.style.display = isHovering ? 'block' : 'none';
      submenu.style.opacity = isHovering ? '1' : '0';
      submenu.style.visibility = isHovering ? 'visible' : 'hidden';
    }
    return;
  }
  
  // NUCLEAR OPTION: Header is fixed
  if (isHovering) {
    showNuclearDropdown(dropdown);
  } else {
    hideNuclearDropdown(dropdown);
  }
}

function showNuclearDropdown(dropdown) {
  console.log('[Dropdown Nuclear] Showing nuclear dropdown');
  
  // Set as active dropdown
  activeDropdown = dropdown;
  
  // Check if we already have a cloned version
  if (clonedDropdowns.has(dropdown)) {
    const cloned = clonedDropdowns.get(dropdown);
    // Clear any pending hide timeout
    if (cloned._hideTimeout) {
      clearTimeout(cloned._hideTimeout);
      cloned._hideTimeout = null;
    }
    
    // Recalculate position (user may have scrolled)
    const rect = dropdown.getBoundingClientRect();
    cloned.style.top = rect.bottom + 'px';
    cloned.style.left = rect.left + 'px';
    
    // Add visible class (CSS will handle opacity and visibility with !important)
    cloned.classList.add('pmi-submenu-visible');
    cloned.style.transform = 'translateY(0)';
    
    // Add mouse events to cloned submenu
    cloned.addEventListener('mouseenter', function() {
      // Keep dropdown active when mouse enters cloned submenu
      activeDropdown = dropdown;
      if (cloned._hideTimeout) {
        clearTimeout(cloned._hideTimeout);
        cloned._hideTimeout = null;
      }
    });
    
    cloned.addEventListener('mouseleave', function() {
      // Hide after delay when mouse leaves cloned submenu
      cloned._hideTimeout = setTimeout(() => {
        if (activeDropdown === dropdown) {
          handleDropdownHover(dropdown, false);
        }
      }, 200);
    });
    
    return;
  }
  
  // Clone the submenu
  const originalSubmenu = dropdown._originalSubmenu;
  if (!originalSubmenu) return;
  
  const cloned = originalSubmenu.cloneNode(true);
  cloned.classList.add('pmi-submenu-nuclear');
  
  // Position it absolutely on the page
  const rect = dropdown.getBoundingClientRect();
  cloned.style.position = 'fixed';
  cloned.style.top = rect.bottom + 'px';
  cloned.style.left = rect.left + 'px';
  cloned.style.zIndex = '2147483647';
  cloned.style.transform = 'translateY(0)';
  cloned.style.contain = 'none';
  
  // Add visible class
  cloned.classList.add('pmi-submenu-visible');
  
  // Add mouse events to cloned submenu
  cloned.addEventListener('mouseenter', function() {
    // Keep dropdown active when mouse enters cloned submenu
    activeDropdown = dropdown;
    if (cloned._hideTimeout) {
      clearTimeout(cloned._hideTimeout);
      cloned._hideTimeout = null;
    }
  });
  
  cloned.addEventListener('mouseleave', function() {
    // Hide after delay when mouse leaves cloned submenu
    cloned._hideTimeout = setTimeout(() => {
      if (activeDropdown === dropdown) {
        handleDropdownHover(dropdown, false);
      }
    }, 200);
  });
  
  // Add to body
  document.body.appendChild(cloned);
  
  // Store reference
  clonedDropdowns.set(dropdown, cloned);
  
  console.log('[Dropdown Nuclear] Cloned dropdown created and positioned');
}

function hideNuclearDropdown(dropdown) {
  const cloned = clonedDropdowns.get(dropdown);
  if (cloned) {
    // Clear any previous timeout
    if (cloned._hideTimeout) {
      clearTimeout(cloned._hideTimeout);
    }
    
    // Remove visible class (CSS will handle opacity and visibility)
    cloned.classList.remove('pmi-submenu-visible');
    
    // Clear active dropdown if it's this one
    if (activeDropdown === dropdown) {
      activeDropdown = null;
    }
    
    cloned._hideTimeout = null;
  }
}