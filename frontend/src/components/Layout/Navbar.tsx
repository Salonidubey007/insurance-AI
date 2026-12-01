import React, { useState } from 'react';
import {
  AppBar, Avatar, Badge, Box, Button, ButtonGroup, Chip, Collapse, Divider,
  Drawer, IconButton, Link, List, ListItemButton, ListItemIcon, ListItemText,
  Menu, MenuItem, Stack, Toolbar, Tooltip, Typography, useMediaQuery, useTheme,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import ShoppingBagOutlinedIcon from '@mui/icons-material/ShoppingBagOutlined';
import TranslateIcon from '@mui/icons-material/Translate';
import PaletteOutlinedIcon from '@mui/icons-material/PaletteOutlined';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import LogoutIcon from '@mui/icons-material/Logout';
import PolicyOutlinedIcon from '@mui/icons-material/PolicyOutlined';
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined';
import AssessmentOutlinedIcon from '@mui/icons-material/AssessmentOutlined';
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import FamilyRestroomOutlinedIcon from '@mui/icons-material/FamilyRestroomOutlined';
import MemoryOutlinedIcon from '@mui/icons-material/MemoryOutlined';
import TimelineOutlinedIcon from '@mui/icons-material/TimelineOutlined';
import EventOutlinedIcon from '@mui/icons-material/EventOutlined';
import SmartToyOutlinedIcon from '@mui/icons-material/SmartToyOutlined';
import FindInPageOutlinedIcon from '@mui/icons-material/FindInPageOutlined';
import CompareArrowsOutlinedIcon from '@mui/icons-material/CompareArrowsOutlined';
import FeedbackOutlinedIcon from '@mui/icons-material/FeedbackOutlined';
import BusinessOutlinedIcon from '@mui/icons-material/BusinessOutlined';
import AdminPanelSettingsOutlinedIcon from '@mui/icons-material/AdminPanelSettingsOutlined';
import VerifiedUserOutlinedIcon from '@mui/icons-material/VerifiedUserOutlined';
import AutoAwesomeOutlinedIcon from '@mui/icons-material/AutoAwesomeOutlined';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import HealthAndSafetyOutlinedIcon from '@mui/icons-material/HealthAndSafetyOutlined';
import DirectionsCarOutlinedIcon from '@mui/icons-material/DirectionsCarOutlined';
import FlightTakeoffOutlinedIcon from '@mui/icons-material/FlightTakeoffOutlined';
import HomeWorkOutlinedIcon from '@mui/icons-material/HomeWorkOutlined';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import ExpandLess from '@mui/icons-material/ExpandLess';
import ExpandMore from '@mui/icons-material/ExpandMore';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { THEMES } from '../../theme';
import { ThemeMode } from '../../types';
import BrandLogo from '../BrandLogo';
import Footer from '../Footer';
import ChatbotWidget from '../ChatbotWidget';

type NavItem = { label: string; path: string; icon: React.ReactNode };

const SIDEBAR_WIDTH = 256;
const SIDEBAR_COLLAPSED = 70;

const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, logout, cart, themeMode, setThemeMode, language, setLanguage, t } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(true);
  const [themeAnchor, setThemeAnchor] = useState<HTMLElement | null>(null);
  const [profileAnchor, setProfileAnchor] = useState<HTMLElement | null>(null);

  const overviewItems: NavItem[] = [
    { label: t.dashboard, path: '/', icon: <DashboardOutlinedIcon fontSize="small" /> },
    { label: t.recommendations, path: '/recommendations', icon: <AutoAwesomeOutlinedIcon fontSize="small" /> },
    { label: t.policyExplorer, path: '/policies', icon: <PolicyOutlinedIcon fontSize="small" /> },
    { label: t.compareTitle, path: '/compare', icon: <CompareArrowsOutlinedIcon fontSize="small" /> },
  ];

  const categories: NavItem[] = [
    { label: t.categoryHealth, path: '/insurance/health', icon: <HealthAndSafetyOutlinedIcon fontSize="small" /> },
    { label: t.categoryLife, path: '/insurance/life', icon: <FavoriteBorderIcon fontSize="small" /> },
    { label: t.categoryMotor, path: '/insurance/motor', icon: <DirectionsCarOutlinedIcon fontSize="small" /> },
    { label: t.categoryTravel, path: '/insurance/travel', icon: <FlightTakeoffOutlinedIcon fontSize="small" /> },
    { label: t.categoryProperty, path: '/insurance/property', icon: <HomeWorkOutlinedIcon fontSize="small" /> },
    { label: t.categorySME, path: '/insurance/sme', icon: <StorefrontOutlinedIcon fontSize="small" /> },
    { label: t.categoryCorporate, path: '/insurance/corporate', icon: <BusinessOutlinedIcon fontSize="small" /> },
  ];

  const planningTools: NavItem[] = [
    { label: t.copilotCardTitle, path: '/copilot', icon: <SmartToyOutlinedIcon fontSize="small" /> },
    { label: t.insuranceHealthTitle, path: '/insurance-health', icon: <AssessmentOutlinedIcon fontSize="small" /> },
    { label: t.dnaReportTitle, path: '/insurance-dna', icon: <DescriptionOutlinedIcon fontSize="small" /> },
    { label: 'Future Cost Simulator', path: '/digital-twin', icon: <MemoryOutlinedIcon fontSize="small" /> },
    { label: 'Life Event Planner', path: '/life-events', icon: <EventOutlinedIcon fontSize="small" /> },
    { label: t.roadmapTitle, path: '/roadmap', icon: <TimelineOutlinedIcon fontSize="small" /> },
  ];

  const safetyItems: NavItem[] = [
    { label: t.fraudProtectionTitle, path: '/fraud-checker', icon: <VerifiedUserOutlinedIcon fontSize="small" /> },
    { label: 'PDF Policy Analyzer', path: '/policy-analyzer', icon: <FindInPageOutlinedIcon fontSize="small" /> },
    { label: t.insuranceGuide, path: '/guide', icon: <MenuBookOutlinedIcon fontSize="small" /> },
  ];

  const role = user?.role || 'user';
  const userType = user?.user_type || 'Customer';
  const userTypeLabels: Record<string, string> = {
    Customer: t.userTypeCustomer,
    'Individual Customer': t.userTypeCustomer,
    'Family Customer': t.userTypeFamily,
    'Corporate Customer': t.userTypeCorporate,
    'SME Customer': t.userTypeSme,
    'Insurance Company Admin': t.userTypeInsurerAdmin,
    'Super Admin': t.userTypeSuperAdmin,
  };
  const themeLabels: Record<ThemeMode, string> = {
    light: t.themeLight,
    dark: t.themeDark,
    ocean: t.themeOcean,
    saffron: t.themeSaffron,
  };
  const adminItems: NavItem[] = [
    ...(role === 'company_admin' || role === 'admin' || role === 'superadmin'
      ? [{ label: t.myPolicies, path: '/company-admin', icon: <BusinessOutlinedIcon fontSize="small" /> }]
      : []),
    ...(role === 'superadmin'
      ? [{ label: t.companies, path: '/superadmin', icon: <AdminPanelSettingsOutlinedIcon fontSize="small" /> }]
      : []),
  ];

  const goTo = (path: string) => {
    navigate(path);
    setProfileAnchor(null);
    setMobileOpen(false);
  };

  const allNamedRoutes = [
    ...overviewItems,
    ...categories,
    ...planningTools,
    ...safetyItems,
    ...adminItems,
    { label: t.myProfile, path: '/profile' },
    { label: t.cart, path: '/cart' },
    { label: t.feedback, path: '/feedback' },
  ];
  const currentPageLabel = allNamedRoutes.find((item) => item.path === location.pathname)?.label;

  const renderNavItem = (item: NavItem, compact: boolean) => {
    const active = location.pathname === item.path;
    const btn = (
      <ListItemButton
        key={item.path}
        selected={active}
        onClick={() => goTo(item.path)}
        sx={{
          mx: 1,
          my: 0.25,
          borderRadius: 2,
          minHeight: 40,
          justifyContent: compact ? 'center' : 'flex-start',
          px: compact ? 1.25 : 1.75,
          '&.Mui-selected': {
            bgcolor: 'primary.main',
            color: 'primary.contrastText',
            '& .MuiListItemIcon-root': { color: 'primary.contrastText' },
            '&:hover': { bgcolor: 'primary.dark' },
          },
        }}
      >
        <ListItemIcon sx={{ minWidth: compact ? 0 : 34, color: active ? 'inherit' : 'text.secondary' }}>
          {item.icon}
        </ListItemIcon>
        {!compact && (
          <ListItemText
            primary={item.label}
            primaryTypographyProps={{
              fontSize: '0.84rem',
              fontWeight: active ? 700 : 500,
              noWrap: true,
            }}
          />
        )}
      </ListItemButton>
    );

    return compact ? (
      <Tooltip key={item.path} title={item.label} placement="right">
        {btn}
      </Tooltip>
    ) : (
      btn
    );
  };

  const renderSidebarContent = (compact: boolean) => (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', py: 1.5 }}>
      <List disablePadding>
        {!compact && (
          <Typography variant="overline" color="text.secondary" sx={{ px: 2.25, py: 0.5, display: 'block', fontSize: '0.68rem' }}>
            Overview
          </Typography>
        )}
        {overviewItems.map((item) => renderNavItem(item, compact))}
      </List>

      <Divider sx={{ my: 1.25, mx: 1.5 }} />

      {/* Insurance Categories */}
      <List disablePadding>
        {!compact ? (
          <ListItemButton onClick={() => setCategoriesOpen(!categoriesOpen)} sx={{ px: 2.25, py: 0.5 }}>
            <Typography variant="overline" color="text.secondary" sx={{ flexGrow: 1, fontSize: '0.68rem' }}>
              {t.insuranceTypes}
            </Typography>
            {categoriesOpen ? <ExpandLess fontSize="small" color="action" /> : <ExpandMore fontSize="small" color="action" />}
          </ListItemButton>
        ) : null}
        <Collapse in={compact || categoriesOpen} timeout="auto" unmountOnExit>
          {categories.map((item) => renderNavItem(item, compact))}
        </Collapse>
      </List>

      <Divider sx={{ my: 1.25, mx: 1.5 }} />

      {/* Planning & Intelligence Tools */}
      <List disablePadding>
        {!compact && (
          <Typography variant="overline" color="text.secondary" sx={{ px: 2.25, py: 0.5, display: 'block', fontSize: '0.68rem' }}>
            Understand & Plan
          </Typography>
        )}
        {planningTools.map((item) => renderNavItem(item, compact))}
      </List>

      <Divider sx={{ my: 1.25, mx: 1.5 }} />

      {/* Safety & Learning */}
      <List disablePadding>
        {!compact && (
          <Typography variant="overline" color="text.secondary" sx={{ px: 2.25, py: 0.5, display: 'block', fontSize: '0.68rem' }}>
            {t.safetyCenter}
          </Typography>
        )}
        {safetyItems.map((item) => renderNavItem(item, compact))}
      </List>

      {adminItems.length > 0 && (
        <>
          <Divider sx={{ my: 1.25, mx: 1.5 }} />
          <List disablePadding>
            {!compact && (
              <Typography variant="overline" color="text.secondary" sx={{ px: 2.25, py: 0.5, display: 'block', fontSize: '0.68rem' }}>
                Administration
              </Typography>
            )}
            {adminItems.map((item) => renderNavItem(item, compact))}
          </List>
        </>
      )}
    </Box>
  );

  const sidebarWidth = collapsed ? SIDEBAR_COLLAPSED : SIDEBAR_WIDTH;

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', bgcolor: 'background.default' }}>
      {/* Top AppBar */}
      <AppBar
        position="sticky"
        color="inherit"
        elevation={0}
        sx={{
          zIndex: (muiTheme) => muiTheme.zIndex.drawer + 1,
          borderBottom: '1px solid',
          borderColor: 'divider',
          bgcolor: 'background.paper',
        }}
      >
        <Toolbar sx={{ minHeight: { xs: 60, md: 66 }, px: { xs: 1.5, md: 2.5 }, gap: 1 }}>
          {isMobile ? (
            <IconButton aria-label={t.openNavigation} onClick={() => setMobileOpen(true)} edge="start">
              <MenuIcon />
            </IconButton>
          ) : (
            <Tooltip title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
              <IconButton size="small" onClick={() => setCollapsed((c) => !c)} sx={{ mr: 0.5 }}>
                {collapsed ? <ChevronRightIcon /> : <ChevronLeftIcon />}
              </IconButton>
            </Tooltip>
          )}

          <Box sx={{ mr: 'auto' }}>
            <BrandLogo
              brandName={t.brandName}
              tagline={t.tagline}
              showTagline={!isMobile}
              onClick={() => goTo('/')}
            />
          </Box>

          {/* Right Quick Actions */}
          <Stack direction="row" spacing={0.75} alignItems="center">
            {!isMobile && (
              <Button
                size="small"
                variant="contained"
                startIcon={<AutoAwesomeOutlinedIcon sx={{ fontSize: '16px !important' }} />}
                onClick={() => goTo('/recommendations')}
                sx={{ mr: 0.5 }}
              >
                {t.recommendations}
              </Button>
            )}

            {!isMobile ? (
              <ButtonGroup size="small" variant="outlined" aria-label={t.language} sx={{ '& .MuiButton-root': { px: 1.2, py: 0.35, minWidth: 0, fontSize: '0.75rem' } }}>
                <Button onClick={() => setLanguage('en')} variant={language === 'en' ? 'contained' : 'outlined'}>EN</Button>
                <Button onClick={() => setLanguage('hi')} variant={language === 'hi' ? 'contained' : 'outlined'}>हिंदी</Button>
              </ButtonGroup>
            ) : (
              <Tooltip title={t.language}>
                <IconButton size="small" aria-label={t.language} onClick={() => setLanguage(language === 'en' ? 'hi' : 'en')}>
                  <TranslateIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            )}

            <Tooltip title={t.theme}>
              <IconButton size="small" aria-label={t.theme} onClick={(e) => setThemeAnchor(e.currentTarget)}>
                <PaletteOutlinedIcon fontSize="small" />
              </IconButton>
            </Tooltip>

            <Tooltip title={t.cart}>
              <IconButton size="small" aria-label={t.cart} onClick={() => goTo('/cart')}>
                <Badge badgeContent={cart.length} color="primary" max={9}>
                  <ShoppingBagOutlinedIcon fontSize="small" />
                </Badge>
              </IconButton>
            </Tooltip>

            <Button
              onClick={(e) => setProfileAnchor(e.currentTarget)}
              sx={{
                minWidth: 0,
                pl: 0.5,
                pr: { xs: 0.5, sm: 1.25 },
                py: 0.4,
                borderRadius: 99,
                border: '1px solid',
                borderColor: 'divider',
                color: 'text.primary',
                gap: 1,
              }}
            >
              <Avatar sx={{ width: 28, height: 28, bgcolor: 'primary.main', fontSize: 13, fontWeight: 700 }}>
                {(user?.full_name || user?.email || '?').charAt(0).toUpperCase()}
              </Avatar>
              {!isMobile && (
                <Typography variant="body2" fontWeight={600} sx={{ maxWidth: 110, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {user?.full_name?.split(' ')[0] || t.myProfile}
                </Typography>
              )}
            </Button>
          </Stack>
        </Toolbar>
      </AppBar>

      {/* Theme Selector Menu */}
      <Menu anchorEl={themeAnchor} open={Boolean(themeAnchor)} onClose={() => setThemeAnchor(null)} MenuListProps={{ dense: true }} PaperProps={{ sx: { mt: 1, minWidth: 160 } }}>
        {(Object.keys(THEMES) as ThemeMode[]).map((key) => (
          <MenuItem
            key={key}
            selected={themeMode === key}
            onClick={() => { setThemeMode(key); setThemeAnchor(null); }}
          >
            <Typography variant="body2" fontWeight={themeMode === key ? 700 : 500}>{themeLabels[key]}</Typography>
          </MenuItem>
        ))}
      </Menu>

      {/* Profile Menu */}
      <Menu anchorEl={profileAnchor} open={Boolean(profileAnchor)} onClose={() => setProfileAnchor(null)} PaperProps={{ sx: { mt: 1, minWidth: 230 } }}>
        <Box sx={{ px: 2, py: 1.25 }}>
          <Typography variant="body2" fontWeight={700}>{user?.full_name || user?.email}</Typography>
          <Typography variant="caption" color="text.secondary" display="block">{user?.email}</Typography>
          <Chip size="small" label={userTypeLabels[userType] || t.userTypeCustomer} sx={{ mt: 0.75 }} />
        </Box>
        <Divider />
        <MenuItem onClick={() => goTo('/profile')}><PersonOutlineIcon sx={{ mr: 1.25, fontSize: 18 }} />{t.myProfile}</MenuItem>
        <MenuItem onClick={() => goTo('/recommendations')}><DashboardOutlinedIcon sx={{ mr: 1.25, fontSize: 18 }} />{t.recommendations}</MenuItem>
        <MenuItem onClick={() => goTo('/compare')}><CompareArrowsOutlinedIcon sx={{ mr: 1.25, fontSize: 18 }} />{t.compareTitle}</MenuItem>
        <MenuItem onClick={() => goTo('/feedback')}><FeedbackOutlinedIcon sx={{ mr: 1.25, fontSize: 18 }} />{t.feedback}</MenuItem>
        {adminItems.map((item) => (
          <MenuItem key={item.path} onClick={() => goTo(item.path)}>
            {item.icon}
            <Typography variant="body2" sx={{ ml: 1.25 }}>{item.label}</Typography>
          </MenuItem>
        ))}
        <Divider />
        <MenuItem onClick={() => { logout(); setProfileAnchor(null); }} sx={{ color: 'error.main' }}>
          <LogoutIcon sx={{ mr: 1.25, fontSize: 18 }} />{t.logout}
        </MenuItem>
      </Menu>

      {/* Mobile Drawer */}
      <Drawer anchor="left" open={mobileOpen} onClose={() => setMobileOpen(false)}>
        <Box sx={{ width: 280, pt: 1 }}>
          <Box sx={{ px: 2, py: 1.25 }}>
            <BrandLogo brandName={t.brandName} tagline={user?.full_name || user?.email} showTagline size={32} />
          </Box>
          <Divider />
          {renderSidebarContent(false)}
        </Box>
      </Drawer>

      {/* Body = Left Sidebar + Main Content */}
      <Box sx={{ display: 'flex', flex: 1 }}>
        {!isMobile && (
          <Box
            component="aside"
            sx={{
              width: sidebarWidth,
              flexShrink: 0,
              borderRight: '1px solid',
              borderColor: 'divider',
              bgcolor: 'background.paper',
              transition: 'width 180ms ease',
              position: 'sticky',
              top: 66,
              height: 'calc(100vh - 66px)',
              overflowY: 'auto',
              overflowX: 'hidden',
            }}
          >
            {renderSidebarContent(collapsed)}
          </Box>
        )}

        <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
          <Box component="main" sx={{ flex: 1, maxWidth: 1280, width: '100%', mx: 'auto', px: { xs: 2, md: 3.5 }, py: { xs: 2.5, md: 3.5 } }}>
            {currentPageLabel && location.pathname !== '/' && (
              <Stack direction="row" spacing={0.75} alignItems="center" sx={{ mb: 2 }}>
                <Link component="button" variant="caption" underline="hover" color="text.secondary" onClick={() => navigate('/')}>
                  {t.dashboard}
                </Link>
                <Typography variant="caption" color="text.disabled">/</Typography>
                <Typography variant="caption" color="text.primary" fontWeight={600}>
                  {currentPageLabel}
                </Typography>
              </Stack>
            )}
            {children}
          </Box>
          <Footer />
        </Box>
      </Box>

      <ChatbotWidget />
    </Box>
  );
};

export default Layout;
