import React, { useState, useContext, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import headerlogo from '../assets/headerlogo.png';
import headerlogoDark from '../assets/headerlogoDark.png';
import ProfileMenu from './ProfileMenu'
import NotificationBell from './NotificationBell'
import { ThemeContext } from '../theme/ThemeContext';
import { useUser } from '../context/UserContext';

interface SidebarProps {
  isDarkMode: boolean;
  toggleDarkMode: () => void;
}

interface NavItem {
  to: string;
  label: string;
  sub?: NavItem[];
  icon?: React.ReactNode;
  memberOnly?: boolean;
}

const navItems: NavItem[] = [
  { 
    to: '/dashboard',    
    label: 'Dashboard',
    icon: (
      <svg className="w-5 h-5 mr-2 text-current" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 24 24">
        <path d="M13.5 2c-.178 0-.356.013-.492.022l-.074.005a1 1 0 0 0-.934.998V11a1 1 0 0 0 1 1h7.975a1 1 0 0 0 .998-.934l.005-.074A7.04 7.04 0 0 0 22 10.5 8.5 8.5 0 0 0 13.5 2Z"/>
        <path d="M11 6.025a1 1 0 0 0-1.065-.998 8.5 8.5 0 1 0 9.038 9.039A1 1 0 0 0 17.975 13H11V6.025Z"/>
      </svg>
    )
  },
  { 
    to: '/my-payments', 
    label: 'My Payments',
    memberOnly: true,
    icon: (
      <svg className="w-5 h-5 mr-2 text-current" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 20 20">
        <path d="M4 4a2 2 0 00-2 2v4a2 2 0 002 2V6h10a2 2 0 00-2-2H4zm2 6a2 2 0 012-2h8a2 2 0 012 2v4a2 2 0 01-2 2H8a2 2 0 01-2-2v-4zm6 4a2 2 0 100-4 2 2 0 000 4z"/>
      </svg>
    )
  },
  { 
    to: '/my-events', 
    label: 'Upcoming Events',
    memberOnly: true,
    icon: (
      <svg className="w-5 h-5 mr-2 text-current" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 24 24">
        <path fillRule="evenodd" d="M5 5a1 1 0 0 0 1-1 1 1 0 1 1 2 0 1 1 0 0 0 1 1h1a1 1 0 0 0 1-1 1 1 0 1 1 2 0 1 1 0 0 0 1 1h1a1 1 0 0 0 1-1 1 1 0 1 1 2 0 1 1 0 0 0 1 1 2 2 0 0 1 2 2v1a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a2 2 0 0 1 2-2ZM3 19v-7a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Zm6.01-6a1 1 0 1 0-2 0 1 1 0 0 0 2 0Zm2 0a1 1 0 1 1 2 0 1 1 0 0 1-2 0Zm6 0a1 1 0 1 0-2 0 1 1 0 0 0 2 0Zm-10 4a1 1 0 1 1 2 0 1 1 0 0 1-2 0Zm6 0a1 1 0 1 0-2 0 1 1 0 0 0 2 0Zm2 0a1 1 0 1 1 2 0 1 1 0 0 1-2 0Z" clipRule="evenodd"/>
      </svg>
    )
  },
  { 
    to: '/registrations', 
    label: 'Registrations',
    icon: (
      <svg className="w-5 h-5 mr-2 text-current" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 24 24">
        <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8Zm-5 8a4 4 0 014-4h.5a5.5 5.5 0 000 8H7a4 4 0 01-4-4Zm14-8a4 4 0 100 8 4 4 0 000-8Zm3 12h-1.1a5.5 5.5 0 00-.47-.76 5.99 5.99 0 013.07 5.24A2 2 0 0121.5 22H20a2 2 0 01-2-2 4 4 0 014-4Z" clipRule="evenodd"/>
        <path d="M12 13a3 3 0 100 6 3 3 0 000-6Z"/>
      </svg>
    )
  },
  { 
    to: '/members',      
    label: 'Members',
    icon: (
      <svg className="w-5 h-5 mr-2 text-current" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 24 24">
        <path fillRule="evenodd" d="M12 6a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Zm-1.5 8a4 4 0 0 0-4 4 2 2 0 0 0 2 2h7a2 2 0 0 0 2-2 4 4 0 0 0-4-4h-3Zm6.82-3.096a5.51 5.51 0 0 0-2.797-6.293 3.5 3.5 0 1 1 2.796 6.292ZM19.5 18h.5a2 2 0 0 0 2-2 4 4 0 0 0-4-4h-1.1a5.503 5.503 0 0 1-.471.762A5.998 5.998 0 0 1 19.5 18ZM4 7.5a3.5 3.5 0 0 1 5.477-2.889 5.5 5.5 0 0 0-2.796 6.293A3.501 3.501 0 0 1 4 7.5ZM7.1 12H6a4 4 0 0 0-4 4 2 2 0 0 0 2 2h.5a5.998 5.998 0 0 1 3.071-5.238A5.505 5.505 0 0 1 7.1 12Z" clipRule="evenodd"/>
      </svg>
    )
  },
  { 
    to: '/requirements', 
    label: 'Requirements',
    icon: (
      <svg className="w-5 h-5 mr-2 text-current" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 24 24">
        <path fillRule="evenodd" d="M9 2a1 1 0 0 0-1 1H6a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2h-2a1 1 0 0 0-1-1H9Zm1 2h4v2h1a1 1 0 1 1 0 2H9a1 1 0 0 1 0-2h1V4Zm5.707 8.707a1 1 0 0 0-1.414-1.414L11 14.586l-1.293-1.293a1 1 0 0 0-1.414 1.414l2 2a1 1 0 0 0 1.414 0l4-4Z" clipRule="evenodd"/>
      </svg>
    )
  },
  { 
    to: '/transactions', 
    label: 'Transactions',
    icon: (
      <svg className="w-5 h-5 mr-2 text-current" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 24 24">
        <path fillRule="evenodd" d="M7 6a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-2v-4a3 3 0 0 0-3-3H7V6Z" clipRule="evenodd"/>
        <path fillRule="evenodd" d="M2 11a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-7Zm7.5 1a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z" clipRule="evenodd"/>
        <path d="M10.5 14.5a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z"/>
      </svg>
    )
  },
  { 
    to: '/attendance',   
    label: 'Attendance',
    icon: (
      <svg className="w-5 h-5 mr-2 text-current" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 24 24">
        <path fillRule="evenodd" d="M8 3a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1h2a2 2 0 0 1 2 2v15a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h2Zm6 1h-4v2H9a1 1 0 0 0 0 2h6a1 1 0 1 0 0-2h-1V4Zm-3 8a1 1 0 0 1 1-1h3a1 1 0 1 1 0 2h-3a1 1 0 0 1-1-1Zm-2-1a1 1 0 1 0 0 2h.01a1 1 0 1 0 0-2H9Zm2 5a1 1 0 0 1 1-1h3a1 1 0 1 1 0 2h-3a1 1 0 0 1-1-1Zm-2-1a1 1 0 1 0 0 2h.01a1 1 0 1 0 0-2H9Z" clipRule="evenodd"/>
      </svg>
    ),
    sub: [
      { to: '/attendance/list',   label: 'List' },
      { to: '/attendance/config', label: 'Configuration' },
      { to: '/attendance/scan',   label: 'QR Scanner' },
    ]
  },

  { 
    to: '/approvals',   
    label: 'Approvals',
    icon: (
      <svg className="w-5 h-5 mr-2 text-current" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 24 24">
        <path fillRule="evenodd" d="M15.03 9.684h3.965c.322 0 .64.08.925.232.286.153.532.374.717.645a2.109 2.109 0 0 1 .242 1.883l-2.36 7.201c-.288.814-.48 1.355-1.884 1.355-2.072 0-4.276-.677-6.157-1.256-.472-.145-.924-.284-1.348-.404h-.115V9.478a25.485 25.485 0 0 0 4.238-5.514 1.8 1.8 0 0 1 .901-.83 1.74 1.74 0 0 1 1.21-.048c.396.13.736.397.96.757.225.36.32.788.269 1.211l-1.562 4.63ZM4.177 10H7v8a2 2 0 1 1-4 0v-6.823C3 10.527 3.527 10 4.176 10Z" clipRule="evenodd"/>
      </svg>
    )
  },
  {
    to: '/reports',
    label: 'Reports',
    icon: (
      <svg className="w-5 h-5 mr-2 text-current" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 24 24">
        <path fillRule="evenodd" d="M9 7V2.221a2 2 0 0 0-.5.365L4.586 6.5a2 2 0 0 0-.365.5H9Zm2 0V2h7a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V9h5a2 2 0 0 0 2-2Zm-1 9a1 1 0 1 0-2 0v2a1 1 0 1 0 2 0v-2Zm2-5a1 1 0 0 1 1 1v6a1 1 0 1 1-2 0v-6a1 1 0 0 1 1-1Zm4 4a1 1 0 1 0-2 0v3a1 1 0 1 0 2 0v-3Z" clipRule="evenodd"/>
      </svg>
    ),
    sub: [
      { to: '/reports/attendance-report',label: 'Event Attendance' },
      { to: '/reports/transaction-report', label: 'Transactional Fees' },
    ]
  },
  { 
    to: '/history',      
    label: 'History',
    icon: (
      <svg className="w-5 h-5 mr-2 text-current" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 24 24">
        <path fillRule="evenodd" d="M5.617 2.076a1 1 0 0 1 1.09.217L8 3.586l1.293-1.293a1 1 0 0 1 1.414 0L12 3.586l1.293-1.293a1 1 0 0 1 1.414 0L16 3.586l1.293-1.293A1 1 0 0 1 19 3v18a1 1 0 0 1-1.707.707L16 20.414l-1.293 1.293a1 1 0 0 1-1.414 0L12 20.414l-1.293 1.293a1 1 0 0 1-1.414 0L8 20.414l-1.293 1.293A1 1 0 0 1 5 21V3a1 1 0 0 1 .617-.924ZM9 7a1 1 0 0 0 0 2h6a1 1 0 1 0 0-2H9Zm0 4a1 1 0 1 0 0 2h6a1 1 0 1 0 0-2H9Zm0 4a1 1 0 1 0 0 2h6a1 1 0 1 0 0-2H9Z" clipRule="evenodd"/>
      </svg>
    )
  },
];

const Sidebar: React.FC = () => {
  const { theme } = useContext(ThemeContext);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const [isMobile, setIsMobile] = useState(() => window.matchMedia('(max-width: 639px)').matches);
  const [openReports, setOpenReports] = useState(false);
  const [openAttendance, setOpenAttendance] = useState(false);
  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false);
  const { pathname } = useLocation();
  const [activeItem, setActiveItem] = useState<string | null>(null);
  const { userRole, isLoading } = useUser();

  const filteredNavItems = React.useMemo(() => {
    if (userRole === 'member') {
      return navItems.filter(item => item.memberOnly || ['dashboard', 'history'].includes(item.label.toLowerCase()));
    }
    const adminItems = navItems.filter(item => !item.memberOnly);
    // Only show Approvals for adviser
    if (userRole !== 'adviser') {
      return adminItems.filter(item => item.label !== 'Approvals');
    }
    return adminItems;
  }, [userRole]);

  // Find active item and manage submenu states
  useEffect(() => {
    const query = window.matchMedia('(max-width: 639px)');
    const update = () => setIsMobile(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    let activeKey: string | undefined;
    let shouldOpenReports = false;
    let shouldOpenAttendance = false;
    
    for (const itm of filteredNavItems) {
      if (itm.sub) {
        const sub = itm.sub.find(s => pathname.startsWith(s.to));
        if (sub) { 
          activeKey = sub.to;
          if (itm.to === '/reports') shouldOpenReports = true;
          if (itm.to === '/attendance') shouldOpenAttendance = true;
          break; 
        }
      }
      if (pathname.startsWith(itm.to)) {
        activeKey = itm.to;
        break;
      }
    }
    
    // Only update submenu states if they should change based on active route
    // Don't close submenus that are manually opened
    if (shouldOpenReports) setOpenReports(true);
    if (shouldOpenAttendance) setOpenAttendance(true);
    
    setActiveItem(activeKey || null);
  }, [pathname, filteredNavItems]);

  useEffect(() => {
    if (!sidebarOpen) return;
    const toggleButton = toggleRef.current;

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSidebarOpen(false);
    };

    document.addEventListener('keydown', closeOnEscape);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', closeOnEscape);
      document.body.style.overflow = previousOverflow;
      toggleButton?.focus();
    };
  }, [sidebarOpen]);

  return (
    <>
      {/* Navbar */}
      <nav className="fixed top-0 z-50 w-full bg-white border-b border-gray-200 dark:bg-gray-800 dark:border-gray-700">
        <div className="px-3 py-3 lg:px-5 lg:pl-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center justify-start rtl:justify-end">
              {/* Mobile hamburger button */}
              <button
                  ref={toggleRef}
                  type="button"
                   className="inline-flex items-center p-2 text-sm text-gray-500 sm:hidden hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-gray-200 dark:text-gray-400 dark:hover:bg-gray-700"
                   onClick={() => setSidebarOpen(o => !o)}
                  aria-expanded={sidebarOpen}
                  aria-label="Toggle sidebar"
                >
                <svg className="w-6 h-6" aria-hidden="true" fill="currentColor" viewBox="0 0 20 20">
                  <path clipRule="evenodd" fillRule="evenodd" d="M2 4.75A.75.75 0 012.75 4h14.5a.75.75 0 010 1.5H2.75A.75.75 0 012 4.75zm0 10.5a.75.75 0 01.75-.75h7.5a.75.75 0 010 1.5h-7.5a.75.75 0 01-.75-.75zM2 10a.75.75 0 01.75-.75h14.5a.75.75 0 010 1.5H2.75A.75.75 0 012 10z" />
                </svg>
              </button>

              {/* Logo */}
              <Link to="/dashboard" className="flex items-center ml-2 md:ml-4">
                <img
                  src={theme === 'dark' ? headerlogoDark : headerlogo}
                  alt="Logo"
                  className="h-8 me-3"
                />
                    <span className="text-2xl font-bold text-[#12262f] dark:text-primary-400">
                            <span className="bg-gradient-to-r from-[#2E9B63] to-[#3FBF7F] bg-clip-text text-transparent">
                              IMS
                            </span>
                            <span className="bg-gradient-to-r from-[#FB8C00] to-[#f45d05] bg-clip-text text-transparent">
                              CCA
                            </span>
                          </span>
              </Link>
            </div>

            {/* Profile dropdown */}
            <div className="flex items-center gap-1">
              <NotificationBell />
              <div className="relative ml-1 inline-block text-left"> 
              <ProfileMenu />
                </div>
              </div>

            </div>
        </div>
      </nav>

      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-gray-900/50 sm:hidden"
        />
      )}

      <aside aria-hidden={isMobile && !sidebarOpen ? true : undefined} {...(isMobile && !sidebarOpen ? { inert: true } : {})} className={`fixed top-0 left-0 z-40 h-screen w-64 pt-20 bg-white dark:bg-gray-800 border-r dark:border-gray-700 transition-transform ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} sm:translate-x-0`}>
      <ul className="relative h-full space-y-1 overflow-y-auto px-2 pb-4 font-medium">
        {isLoading ? (
          // Loading skeleton while fetching user role
          <div className="space-y-1 px-2 py-2">
            {[...Array(6)].map((_, index) => (
              <div
                key={index}
                className="animate-pulse flex items-center px-4 py-2 rounded"
              >
                <div className="w-5 h-5 bg-gray-300 dark:bg-gray-600 rounded mr-2"></div>
                <div className="h-4 bg-gray-300 dark:bg-gray-600 rounded flex-1"></div>
              </div>
            ))}
          </div>
        ) : (
          filteredNavItems.map(item => {
            const isActive = activeItem === item.to || (item.sub && item.sub.some(s => activeItem === s.to));
            
            return (
              <React.Fragment key={item.to}>
                <li className="relative z-10">
                  {item.sub ? (
                    <button
                      onClick={() => {
                        // Toggle submenu when clicking on the main item
                        if (item.to === '/reports') {
                          setOpenReports(prev => !prev);
                        } else if (item.to === '/attendance') {
                          setOpenAttendance(prev => !prev);
                        }
                      }}
                      className={`w-full flex justify-between items-center px-4 py-2 rounded transition-all duration-200 ease-in-out hover:scale-[1.02] transform group ${
                        isActive 
                          ? 'text-white bg-primary-600' 
                          : 'text-gray-900 dark:text-white hover:text-primary-400 dark:hover:text-primary-400'
                      }`}
                    >
                      <div className="flex items-center">
                        {item.icon && (
                          <div className={`transition-colors duration-200 ${
                            isActive 
                              ? 'text-white hover:text-white' 
                              : 'text-gray-800 dark:text-white group-hover:text-primary-400 dark:group-hover:text-primary-400'
                          }`}>
                            {item.icon}
                          </div>
                        )}
                        {item.label}
                      </div>
                      <svg
                        className={`w-4 h-4 transform transition-all duration-300 ${
                          isActive 
                            ? 'text-white hover:text-white' 
                            : 'text-gray-800 dark:text-white group-hover:text-primary-400 dark:group-hover:text-primary-400'
                        } ${(item.to === '/reports' && openReports) || (item.to === '/attendance' && openAttendance) ? 'rotate-180' : ''}`}
                        fill="none" stroke="currentColor" viewBox="0 0 24 24"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                          d={(item.to === '/reports' && openReports) || (item.to === '/attendance' && openAttendance) ? "M19 9l-7 7-7-7" : "M9 5l7 7-7 7"} />
                      </svg>
                    </button>
                  ) : (
                    <Link
                      to={item.to}
                      onClick={() => setSidebarOpen(false)}
                      className={`block px-4 py-2 rounded transition-all duration-200 ease-in-out hover:scale-[1.02] transform group ${
                        isActive 
                          ? 'text-white bg-primary-600' 
                          : 'text-gray-900 dark:text-white hover:text-primary-400 dark:hover:text-primary-400'
                      }`}
                    >
                      <div className="flex items-center">
                        {item.icon && (
                          <div className={`transition-colors duration-200 ${
                            isActive 
                              ? 'text-white hover:text-white' 
                              : 'text-gray-800 dark:text-white group-hover:text-primary-400 dark:group-hover:text-primary-400'
                          }`}>
                            {item.icon}
                          </div>
                        )}
                        {item.label}
                      </div>
                    </Link>
                  )}
                </li>

                {item.sub && (
                  <div
                    className={`overflow-hidden transition-all duration-300 ${
                      (item.to === '/reports' && openReports) || (item.to === '/attendance' && openAttendance) 
                        ? 'max-h-60 mb-1' 
                        : 'max-h-0 -mb-1'
                    }`}
                  >
                    <ul className="ml-7 space-y-1">
                      {item.sub.map(sub => {
                        const isSubActive = activeItem === sub.to;
                        
                        return (
                          <li key={sub.to} className="relative z-10">
                            <Link
                              to={sub.to}
                              onClick={() => setSidebarOpen(false)}
                              className={`block px-4 py-1 rounded transition-all duration-200 ease-in-out hover:scale-[1.02] transform ${
                                isSubActive 
                                  ? 'text-white bg-primary-600' 
                                  : 'text-gray-800 dark:text-gray-300 hover:text-primary-400 dark:hover:text-primary-400'
                              }`}
                            >
                              {sub.label}
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}
              </React.Fragment>
            );
          })
        )}
      </ul>
    </aside>
    </>
  );
};

export default Sidebar;
