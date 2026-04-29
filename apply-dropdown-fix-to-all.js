// Script to apply dropdown fix to all index.html files
// Run this in the browser console on the PMI site

(function() {
  console.log('Starting to apply dropdown fix to all pages...');
  
  // Get all index.html files (excluding preview/ and components/)
  const files = [
    // Root
    '/index.html',
    
    // Company section
    '/company/index.html',
    '/company/mission-vision/index.html',
    '/company/profile/index.html',
    '/company/team/index.html',
    '/company/value-proposition/index.html',
    
    // Consultoria financiera
    '/consultoria-financiera/index.html',
    '/consultoria-financiera/contacto/index.html',
    '/consultoria-financiera/servicios/index.html',
    
    // Contact
    '/contact/index.html',
    
    // Events
    '/events/index.html',
    '/events/financial/index.html',
    '/events/international/index.html',
    '/events/mining/index.html',
    
    // Investors
    '/investors/index.html',
    '/investors/agro/index.html',
    '/investors/information/index.html',
    '/investors/manufacturing/index.html',
    '/investors/mining-opportunities/index.html',
    '/investors/support/index.html',
    
    // Memberships
    '/memberships/index.html',
    '/memberships/copper/index.html',
    '/memberships/gold/index.html',
    '/memberships/how-it-works/index.html',
    '/memberships/silver/index.html',
    
    // Pages
    '/pages/consultoria-financiera/index.html',
    '/pages/consultoria-financiera/contacto/index.html',
    '/pages/consultoria-financiera/servicios/index.html',
    '/pages/portfolio/index.html',
    '/pages/portfolio/accounting-advisory/index.html',
    '/pages/portfolio/family-asset-management/index.html',
    '/pages/portfolio/startup-funding/index.html',
    '/pages/services/index.html',
    '/pages/services/blockchain/index.html',
    '/pages/services/capital-markets/index.html',
    '/pages/services/finance-risk/index.html',
    '/pages/services/portfolio-management/index.html',
    '/pages/services/strategy-development/index.html',
    '/pages/services/technology-advisory/index.html',
    
    // Portfolio
    '/portfolio/index.html',
    
    // Resources
    '/resources/index.html',
    '/resources/insights/index.html',
    '/resources/peruvian-market/index.html',
    '/resources/prd/index.html',
    
    // Sectors
    '/sectors/index.html',
    '/sectors/agro/index.html',
    '/sectors/manufacturing/index.html',
    '/sectors/mining/index.html',
    
    // Services
    '/services/index.html',
    '/services/capital-raising/index.html',
    '/services/opening-markets/index.html'
  ];
  
  console.log(`Found ${files.length} index.html files to update`);
  
  // For each file, we would need to:
  // 1. Add <link rel="stylesheet" href="/assets/dropdown-fix.css"> after pmi-overrides.css
  // 2. Add <script src="/assets/dropdown-nuclear.js" defer></script> before </head>
  
  // Since we can't actually modify files from browser console,
  // this is just a reference for what needs to be done
  
  console.log('To apply fix to all pages, manually:');
  console.log('1. Ensure dropdown-fix.css and dropdown-nuclear.js exist in /assets/');
  console.log('2. In each index.html, add:');
  console.log('   <link rel="stylesheet" href="/assets/dropdown-fix.css">');
  console.log('   <script src="/assets/dropdown-nuclear.js" defer></script>');
  console.log('3. Place them after pmi-overrides.css and before </head>');
  
  return files;
})();