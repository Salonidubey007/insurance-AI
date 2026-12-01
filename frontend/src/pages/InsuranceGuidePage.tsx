import React from 'react';
import {
  Alert, Box, Button, Card, CardContent, Grid, List, ListItem,
  ListItemText, Typography,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import LocalHospitalOutlinedIcon from '@mui/icons-material/LocalHospitalOutlined';
import DirectionsCarOutlinedIcon from '@mui/icons-material/DirectionsCarOutlined';
import FlightTakeoffIcon from '@mui/icons-material/FlightTakeoff';
import BusinessOutlinedIcon from '@mui/icons-material/BusinessOutlined';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import Layout from '../components/Layout/Navbar';
import { useAuth } from '../context/AuthContext';
import { useNavigate, useParams } from 'react-router-dom';
import { TRANSLATIONS } from '../utils/translations';

type TranslationKey = keyof typeof TRANSLATIONS.en;
type InsuranceId = 'life' | 'health' | 'motor' | 'travel' | 'corporate' | 'sme';

interface Subtype {
  title: TranslationKey;
  description: TranslationKey;
  image: string;
}

interface InsuranceInfo {
  title: TranslationKey;
  description: TranslationKey;
  image: string;
  icon: React.ReactNode;
  requiredInfo: TranslationKey[];
  subtypes: Subtype[];
}

const INSURANCE: Record<InsuranceId, InsuranceInfo> = {
  life: {
    title: 'lifeInsurance',
    description: 'lifeInsuranceDescription',
    image: 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=1200&q=85',
    icon: <FavoriteBorderIcon />,
    requiredInfo: ['lifeRequiredIdentity', 'lifeRequiredIncome', 'lifeRequiredHealth', 'lifeRequiredNominee'],
    subtypes: [
      { title: 'termLife', description: 'termLifeDescription', image: 'https://images.unsplash.com/photo-1511895426328-dc8714191300?w=800&q=80' },
      { title: 'wholeLife', description: 'wholeLifeDescription', image: 'https://images.unsplash.com/photo-1511632765486-a01980e01a18?w=800&q=80' },
      { title: 'childPlan', description: 'childPlanDescription', image: 'https://images.unsplash.com/photo-1503454537195-1dcabb73ffb9?w=800&q=80' },
      { title: 'retirementPlan', description: 'retirementPlanDescription', image: 'https://images.unsplash.com/photo-1444653614773-995cb1ef9efa?w=800&q=80' },
    ],
  },
  health: {
    title: 'healthInsurance',
    description: 'healthInsuranceDescription',
    image: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=1200&q=85',
    icon: <LocalHospitalOutlinedIcon />,
    requiredInfo: ['healthRequiredIdentity', 'healthRequiredMembers', 'healthRequiredHistory', 'healthRequiredLocation'],
    subtypes: [
      { title: 'individualHealth', description: 'individualHealthDescription', image: 'https://images.unsplash.com/photo-1579684385127-1ef15d508118?w=800&q=80' },
      { title: 'familyFloater', description: 'familyFloaterDescription', image: 'https://images.unsplash.com/photo-1511895426328-dc8714191300?w=800&q=80' },
      { title: 'seniorHealth', description: 'seniorHealthDescription', image: 'https://images.unsplash.com/photo-1516307365426-bea591f05011?w=800&q=80' },
      { title: 'criticalIllness', description: 'criticalIllnessDescription', image: 'https://images.unsplash.com/photo-1584982751601-97dcc096659c?w=800&q=80' },
      { title: 'topUpHealth', description: 'topUpHealthDescription', image: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?w=800&q=80' },
    ],
  },
  motor: {
    title: 'motorInsurance',
    description: 'motorInsuranceDescription',
    image: 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=1200&q=85',
    icon: <DirectionsCarOutlinedIcon />,
    requiredInfo: ['motorRequiredIdentity', 'motorRequiredVehicle', 'motorRequiredHistory', 'motorRequiredUse'],
    subtypes: [
      { title: 'thirdPartyMotor', description: 'thirdPartyMotorDescription', image: 'https://images.unsplash.com/photo-1503736334956-4c8f8e92946d?w=800&q=80' },
      { title: 'comprehensiveMotor', description: 'comprehensiveMotorDescription', image: 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=800&q=80' },
      { title: 'ownDamageMotor', description: 'ownDamageMotorDescription', image: 'https://images.unsplash.com/photo-1489824904134-891ab64532f1?w=800&q=80' },
    ],
  },
  travel: {
    title: 'travelInsurance',
    description: 'travelInsuranceDescription',
    image: 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=1200&q=85',
    icon: <FlightTakeoffIcon />,
    requiredInfo: ['travelRequiredIdentity', 'travelRequiredTrip', 'travelRequiredHealth', 'travelRequiredDestination'],
    subtypes: [
      { title: 'singleTrip', description: 'singleTripDescription', image: 'https://images.unsplash.com/photo-1500835556837-99ac94a94552?w=800&q=80' },
      { title: 'multiTrip', description: 'multiTripDescription', image: 'https://images.unsplash.com/photo-1501785888041-af3ef285b470?w=800&q=80' },
      { title: 'studentTravel', description: 'studentTravelDescription', image: 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=800&q=80' },
    ],
  },
  corporate: {
    title: 'corporateInsurance',
    description: 'corporateInsuranceDescription',
    image: 'https://images.unsplash.com/photo-1497366754035-f200968a6e72?w=1200&q=85',
    icon: <BusinessOutlinedIcon />,
    requiredInfo: ['businessRequiredRegistration', 'businessRequiredIndustry', 'businessRequiredEmployees', 'businessRequiredAssets'],
    subtypes: [
      { title: 'groupHealth', description: 'groupHealthDescription', image: 'https://images.unsplash.com/photo-1551836022-d5d88e9218df?w=800&q=80' },
      { title: 'groupLife', description: 'groupLifeDescription', image: 'https://images.unsplash.com/photo-1521737711867-e3b97375f902?w=800&q=80' },
      { title: 'professionalIndemnity', description: 'professionalIndemnityDescription', image: 'https://images.unsplash.com/photo-1450101499163-c8848c66ca85?w=800&q=80' },
      { title: 'cyberInsurance', description: 'cyberInsuranceDescription', image: 'https://images.unsplash.com/photo-1510511459019-5dda7724fd87?w=800&q=80' },
    ],
  },
  sme: {
    title: 'smeInsurance',
    description: 'smeInsuranceDescription',
    image: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=1200&q=85',
    icon: <StorefrontOutlinedIcon />,
    requiredInfo: ['businessRequiredRegistration', 'businessRequiredIndustry', 'businessRequiredEmployees', 'businessRequiredAssets'],
    subtypes: [
      { title: 'businessProperty', description: 'businessPropertyDescription', image: 'https://images.unsplash.com/photo-1497366811353-6870744d04b2?w=800&q=80' },
      { title: 'marineInsurance', description: 'marineInsuranceDescription', image: 'https://images.unsplash.com/photo-1494412519320-aa613dfb7738?w=800&q=80' },
      { title: 'professionalIndemnity', description: 'professionalIndemnityDescription', image: 'https://images.unsplash.com/photo-1450101499163-c8848c66ca85?w=800&q=80' },
      { title: 'cyberInsurance', description: 'cyberInsuranceDescription', image: 'https://images.unsplash.com/photo-1510511459019-5dda7724fd87?w=800&q=80' },
      { title: 'businessLiability', description: 'businessLiabilityDescription', image: 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=800&q=80' },
    ],
  },
};

const InsuranceGuidePage: React.FC = () => {
  const { type } = useParams<{ type: string }>();
  const { t } = useAuth();
  const navigate = useNavigate();
  const selected = type && type in INSURANCE ? INSURANCE[type as InsuranceId] : null;

  return (
    <Layout>
      <Button startIcon={<ArrowBackIcon />} onClick={() => navigate(type ? '/' : '/recommendations')} sx={{ mb: 2 }}>
        {type ? t.backToHome : t.backToRecommendations}
      </Button>

      {selected ? (
        <>
          <Box sx={{ position: 'relative', minHeight: 270, display: 'flex', alignItems: 'flex-end', p: { xs: 3, md: 5 }, mb: 4, borderRadius: 3, overflow: 'hidden', color: 'white' }}>
            <Box component="img" src={selected.image} alt={t[selected.title]} sx={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
            <Box sx={{ position: 'absolute', inset: 0, bgcolor: 'rgba(7, 28, 48, 0.62)' }} />
            <Box sx={{ position: 'relative', zIndex: 1 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>{selected.icon}
                <Typography variant="h3" fontWeight={800}>{t[selected.title]}</Typography>
              </Box>
              <Typography variant="h6" sx={{ mt: 1, maxWidth: 760 }}>{t[selected.description]}</Typography>
            </Box>
          </Box>

          <Typography variant="h4" fontWeight={750} gutterBottom>{t.insuranceSubtypes}</Typography>
          <Grid container spacing={2.5} sx={{ mb: 5 }}>
            {selected.subtypes.map((subtype) => (
              <Grid item xs={12} sm={6} md={4} key={subtype.title}>
                <Card variant="outlined" sx={{ height: '100%', borderRadius: 3, overflow: 'hidden' }}>
                  <Box component="img" src={subtype.image} alt={t[subtype.title]} loading="lazy"
                    sx={{ width: '100%', height: 170, objectFit: 'cover', display: 'block' }} />
                  <CardContent>
                    <Typography variant="h6" fontWeight={700}>{t[subtype.title]}</Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 1, lineHeight: 1.7 }}>
                      {t[subtype.description]}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>

          <Card variant="outlined" sx={{ borderRadius: 3, mb: 3 }}>
            <CardContent>
              <Typography variant="h5" fontWeight={750}>{t.whatMayBeRequired}</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>{t.requirementsDisclaimer}</Typography>
              <List>
                {selected.requiredInfo.map((key) => (
                  <ListItem key={key} disableGutters>
                    <ListItemText primary={t[key]} />
                  </ListItem>
                ))}
              </List>
            </CardContent>
          </Card>
          <Alert severity="info" sx={{ mb: 2 }}>{t.policyTermsReminder}</Alert>
        </>
      ) : (
        <>
          <Typography variant="h4" fontWeight={800} mb={1}>{t.educationModuleTitle}</Typography>
          <Typography variant="body1" color="text.secondary" sx={{ maxWidth: 800, mb: 3 }}>
            {t.educationModuleIntro}
          </Typography>
          <Grid container spacing={2.5}>
            {(Object.entries(INSURANCE) as Array<[InsuranceId, InsuranceInfo]>).map(([id, item]) => (
              <Grid item xs={12} sm={6} md={4} key={id}>
                <Card onClick={() => navigate(`/guide/${id}`)} sx={{ height: '100%', borderRadius: 3, overflow: 'hidden', cursor: 'pointer' }}>
                  <Box component="img" src={item.image} alt={t[item.title]} loading="lazy"
                    sx={{ width: '100%', height: 190, objectFit: 'cover', display: 'block' }} />
                  <CardContent>
                    <Typography variant="h6" fontWeight={700}>{t[item.title]}</Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>{t[item.description]}</Typography>
                    <Button size="small" sx={{ mt: 1 }}>{t.learnMore}</Button>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </>
      )}
    </Layout>
  );
};

export default InsuranceGuidePage;
