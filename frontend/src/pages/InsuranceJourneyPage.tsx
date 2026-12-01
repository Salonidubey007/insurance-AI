import React, { useEffect, useState } from 'react';
import {
  Alert, Box, Button, Card, CardContent, Chip, CircularProgress, Divider, Grid,
  List, ListItem, ListItemIcon, ListItemText, MenuItem, Paper, Stack, Step,
  StepLabel, Stepper, TextField, Typography, alpha,
} from '@mui/material';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import WarningAmberOutlinedIcon from '@mui/icons-material/WarningAmberOutlined';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import VerifiedUserOutlinedIcon from '@mui/icons-material/VerifiedUserOutlined';
import CategoryOutlinedIcon from '@mui/icons-material/CategoryOutlined';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import Layout from '../components/Layout/Navbar';
import client from '../api/client';
import { RecommendationScore } from '../types';

type FormValue = string | number | boolean | string[];
type FormField = {
  name: string;
  label: string;
  step?: 0 | 1;
  type?: 'number' | 'text' | 'boolean';
  options?: string[];
  multiple?: boolean;
  multiline?: boolean;
  minimum?: number;
  maximum?: number;
};

type CategoryGuide = {
  image: string;
  whyNeeded: string;
  planTypes: Array<{ name: string; meaning: string }>;
  benefits: string[];
  risksWithout: string[];
  facts: Array<{ stat: string; label: string }>;
};

type JourneyConfig = {
  title: string;
  description: string;
  fields: FormField[];
  education: { title: string; points: string[] };
  guide: CategoryGuide;
};
type JourneyResponse = { recommendations: RecommendationScore[] };

const JOURNEY_CONFIG: Record<string, JourneyConfig> = {
  health: {
    title: 'Health Insurance',
    description: 'Compare cover for hospital treatment, surgeries, and your household.',
    fields: [
      { name: 'age', label: 'Age of primary member', type: 'number', minimum: 18, maximum: 120 },
      { name: 'coverage_type', label: 'Cover type', options: ['Individual', 'Family Floater', 'Senior Citizen', 'Critical Illness', 'Top-Up', 'Super Top-Up'] },
      { name: 'height_cm', label: 'Height (cm)', type: 'number' },
      { name: 'weight_kg', label: 'Weight (kg)', type: 'number' },
      { name: 'smoker', label: 'Do you smoke?', type: 'boolean', options: ['Yes', 'No'] },
      { name: 'alcohol_use', label: 'Do you consume alcohol?', type: 'boolean', options: ['Yes', 'No'] },
      { name: 'coverage_amount', label: 'Desired sum insured (₹)', type: 'number', step: 1 },
      { name: 'adults', label: 'Adults to cover', type: 'number', step: 1, minimum: 1, maximum: 10 },
      { name: 'children', label: 'Children to cover', type: 'number', step: 1, minimum: 0, maximum: 10 },
      { name: 'parents', label: 'Parents to cover', type: 'number', step: 1, minimum: 0, maximum: 10 },
      { name: 'medical_conditions', label: 'Existing conditions', options: ['Diabetes', 'Hypertension', 'Heart Disease', 'Asthma', 'Cancer', 'Kidney Disease', 'Stroke', 'Other'], multiple: true, step: 1 },
      { name: 'surgeries', label: 'Previous surgeries (if any)', multiline: true, step: 1 },
      { name: 'hospitalizations', label: 'Recent hospitalizations (if any)', multiline: true, step: 1 },
      { name: 'annual_budget', label: 'Annual premium budget (₹)', type: 'number', step: 1 },
    ],
    education: { title: 'Before you compare', points: ['Check hospital network, room limits, copayments, exclusions, and waiting periods.', 'Benefits depend on the policy wording; a displayed match is not underwriting or an insurer quote.'] },
    guide: {
      image: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=1200&q=80',
      whyNeeded: 'A single major hospitalization or surgery in a private hospital can cost ₹4–15 Lakhs. Health insurance pays the hospital directly (cashless) so your family savings and emergency funds stay untouched.',
      planTypes: [
        { name: 'Individual Health Plan', meaning: 'Dedicated sum insured for one person — ideal for single earners or parents.' },
        { name: 'Family Floater', meaning: 'One shared cover for spouse and kids at a lower combined premium.' },
        { name: 'Super Top-Up', meaning: 'Affordable extra cover that kicks in once bills cross a deductible threshold.' },
        { name: 'Critical Illness Plan', meaning: 'Pays a lump-sum amount on diagnosis of cancer, stroke, or heart attack.' },
      ],
      benefits: [
        'Cashless hospitalization across network hospitals (no upfront cash scramble).',
        'Covers pre-hospitalization (30–60 days) and post-hospitalization (60–180 days) diagnostics & medicines.',
        'Annual preventive health check-ups & No-Claim Bonus (up to 50–100% extra cover).',
        'Income tax deduction under Section 80D (up to ₹25,000 for self/family + ₹50,000 for senior parents).',
      ],
      risksWithout: [
        'Sudden medical emergencies can wipe out years of savings or force high-interest personal loans.',
        'Waiting periods (24–48 months for pre-existing diseases) mean buying late leaves you uncovered when you need it most.',
        'Relying only on employer group cover leaves your family unprotected during job switches or retirement.',
      ],
      facts: [
        { stat: '~14% / yr', label: 'Healthcare inflation rate in India' },
        { stat: 'Sec 80D', label: 'Tax deduction on annual premium' },
        { stat: '514M+ Indians', label: 'Covered under health schemes (IRDAI)' },
      ],
    },
  },
  life: {
    title: 'Life Insurance',
    description: 'Estimate protection needs for dependents, debts, and future goals.',
    fields: [
      { name: 'annual_income', label: 'Annual income (₹)', type: 'number' },
      { name: 'dependents', label: 'People financially dependent on you', type: 'number' },
      { name: 'outstanding_loans', label: 'Outstanding loans (₹)', type: 'number' },
      { name: 'future_goal', label: 'Main protection goal', options: ['Education', 'Marriage', 'Retirement', 'Income Replacement'], step: 1 },
      { name: 'existing_life_cover', label: 'Existing life cover (₹)', type: 'number', step: 1 },
      { name: 'term_years', label: 'Preferred policy term (years)', type: 'number', step: 1 },
      { name: 'annual_budget', label: 'Annual premium budget (₹)', type: 'number', step: 1 },
    ],
    education: { title: 'How the estimate works', points: ['The estimate uses the profile’s household expenses, age, dependents, loans, and existing cover.', 'Inflation and education costs are assumptions; use the breakdown as a planning estimate, not financial advice.'] },
    guide: {
      image: 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=1200&q=80',
      whyNeeded: 'If your family depends on your income, life insurance ensures that in your absence, their monthly living expenses, home/car loans, and children’s higher education continue without financial hardship.',
      planTypes: [
        { name: 'Pure Term Life Plan', meaning: 'Highest protection (₹1 Cr+ cover) at the lowest premium; pays full sum assured to nominees.' },
        { name: 'Endowment / Guaranteed Plan', meaning: 'Combines life cover with a fixed maturity payout after the policy term.' },
        { name: 'ULIP (Unit Linked)', meaning: 'Splits premium between life cover and market-linked wealth creation.' },
        { name: 'Whole Life / Pension', meaning: 'Provides lifelong protection up to age 85–100 or post-retirement annuity.' },
      ],
      benefits: [
        'Replaces 10–15 years of lost household income so your family maintains their lifestyle.',
        'Prevents home loan or business debt from falling onto your spouse or parents.',
        'Optional riders for Accidental Death, Critical Illness, and Waiver of Premium.',
        'Tax benefits under Section 80C on premiums and Section 10(10D) on death/maturity payouts.',
      ],
      risksWithout: [
        'Dependents may be forced to sell family assets or compromise on children’s education.',
        'Pending EMIs and loans become an immediate burden on surviving family members.',
        'Buying term cover later in life (age 40+) costs 2–3x more in annual premiums.',
      ],
      facts: [
        { stat: '10–15x', label: 'Recommended cover of annual income' },
        { stat: '98%+', label: 'Top-tier insurer Claim Settlement Ratio' },
        { stat: 'Sec 80C & 10(10D)', label: 'Dual tax exemption eligibility' },
      ],
    },
  },
  motor: {
    title: 'Motor Insurance',
    description: 'Find suitable catalogue options for your car, bike, EV, or commercial vehicle.',
    fields: [
      { name: 'vehicle_type', label: 'Vehicle type', options: ['Car', 'Bike', 'Commercial Vehicle', 'EV'] },
      { name: 'manufacturer', label: 'Manufacturer' },
      { name: 'model', label: 'Model' },
      { name: 'variant', label: 'Variant' },
      { name: 'purchase_year', label: 'Purchase year', type: 'number', minimum: 1900, maximum: 2100 },
      { name: 'existing_policy', label: 'Current insurer / policy (optional)', step: 1 },
      { name: 'claim_history', label: 'Claims in the current policy period', options: ['No Claims', 'One Claim', 'Multiple Claims'], step: 1 },
      { name: 'usage', label: 'Vehicle usage', options: ['Personal', 'Commute', 'Commercial'], step: 1 },
      { name: 'add_ons', label: 'Add-ons to consider', options: ['Zero Depreciation', 'Engine Protect', 'Roadside Assistance'], multiple: true, step: 1 },
      { name: 'annual_budget', label: 'Annual premium budget (₹)', type: 'number', step: 1 },
    ],
    education: { title: 'What to compare', points: ['Compare third-party, own-damage, and comprehensive cover.', 'Vehicle-specific premiums require a live insurer quote using registration and vehicle details.'] },
    guide: {
      image: 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=1200&q=80',
      whyNeeded: 'Under the Motor Vehicles Act, at least Third-Party insurance is legally mandatory on Indian roads. Comprehensive motor cover also pays for repairs to your own vehicle after accidents, theft, fire, or floods.',
      planTypes: [
        { name: 'Third-Party Liability (Mandatory)', meaning: 'Covers injury or property damage caused by your vehicle to another person.' },
        { name: 'Comprehensive Cover', meaning: 'Covers both third-party liability AND damage/theft of your own vehicle.' },
        { name: 'Zero Depreciation Add-on', meaning: 'Pays full replacement cost of plastic/metal parts without deducting age depreciation.' },
        { name: 'EV Battery & Engine Protect', meaning: 'Covers water-logging, hydrostatic lock, or expensive EV battery damage.' },
      ],
      benefits: [
        'Cashless repairs across thousands of authorized garages nationwide.',
        '24x7 Roadside Assistance (towing, flat tyre, battery jumpstart) during breakdowns.',
        'No-Claim Bonus (up to 50% discount on renewal premium for claim-free years).',
        'Personal Accident cover of ₹15 Lakh for the owner-driver.',
      ],
      risksWithout: [
        'Driving without valid third-party cover attracts heavy traffic fines and legal liability.',
        'Third-party accident compensation ordered by courts can run into tens of lakhs.',
        'Flooding, theft, or major collision repairs must be paid 100% out of pocket.',
      ],
      facts: [
        { stat: 'Mandatory', label: 'Under Motor Vehicles Act, 1988' },
        { stat: 'Up to 50%', label: 'No-Claim Bonus discount on renewal' },
        { stat: '₹15 Lakh', label: 'Standard owner-driver PA cover' },
      ],
    },
  },
  travel: {
    title: 'Travel Insurance',
    description: 'Compare protection for domestic/international trips, study abroad, or business travel.',
    fields: [
      { name: 'destination', label: 'Destination country / region' },
      { name: 'purpose', label: 'Purpose', options: ['Vacation', 'Education', 'Business'] },
      { name: 'duration_days', label: 'Trip duration (days)', type: 'number', minimum: 1, maximum: 365 },
      { name: 'travelers', label: 'Number of travelers', type: 'number', step: 1, minimum: 1, maximum: 50 },
      { name: 'traveler_ages', label: 'Traveler ages (comma-separated)', step: 1 },
      { name: 'frequency', label: 'Trip frequency', options: ['Single Trip', 'Multi Trip'], step: 1 },
      { name: 'annual_budget', label: 'Budget (₹)', type: 'number', step: 1 },
    ],
    education: { title: 'Check the destination terms', points: ['Review medical limits, emergency assistance, baggage, delay, cancellation, and exclusions.', 'Availability and premiums vary by destination, age, and trip dates; confirm them with the insurer.'] },
    guide: {
      image: 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=1200&q=80',
      whyNeeded: 'Healthcare abroad (especially in the US, Europe, or Schengen countries) can cost ₹50,000+ per day. Travel insurance covers emergency hospitalization, lost passports/baggage, and flight cancellations for a fraction of your trip cost.',
      planTypes: [
        { name: 'Single-Trip International', meaning: 'Tailored for one round-trip holiday or business visit.' },
        { name: 'Annual Multi-Trip', meaning: 'Covers frequent flyers across multiple trips within 12 months.' },
        { name: 'Student Travel Plan', meaning: 'Mandatory for many foreign universities; covers study interruption & sponsor protection.' },
      ],
      benefits: [
        'Emergency cashless medical evacuation and overseas hospitalization cover ($50k–$500k).',
        'Reimbursement for checked-in baggage loss, passport theft, and flight delays.',
        'Trip cancellation protection if an emergency forces you to cancel bookings.',
      ],
      risksWithout: [
        'Schengen & several countries reject visa applications without valid travel medical insurance.',
        'One overseas ER visit or ambulance evacuation can cost more than the entire vacation.',
        'Zero compensation for missed connections, lost luggage, or cancelled hotels.',
      ],
      facts: [
        { stat: 'Visa Rule', label: 'Mandatory for Schengen & many nations' },
        { stat: '< 2% of Trip', label: 'Typical cost for full medical protection' },
        { stat: '24/7 Assist', label: 'Global multilingual emergency helpline' },
      ],
    },
  },
  property: {
    title: 'Property Insurance',
    description: 'Estimate the value of the building and household contents you need to protect.',
    fields: [
      { name: 'property_type', label: 'Property type', options: ['Home', 'Apartment', 'Commercial', 'Warehouse'] },
      { name: 'property_value', label: 'Building value (₹)', type: 'number' },
      { name: 'contents_value', label: 'Contents value (₹)', type: 'number' },
      { name: 'construction_type', label: 'Construction type', options: ['Concrete', 'Brick', 'Wood', 'Mixed'], step: 1 },
      { name: 'ownership_type', label: 'Ownership', options: ['Owner', 'Tenant', 'Lender'], step: 1 },
      { name: 'location_risk', label: 'Location risks to consider', options: ['Flood', 'Fire', 'Earthquake'], multiple: true, step: 1 },
      { name: 'annual_budget', label: 'Annual premium budget (₹)', type: 'number', step: 1 },
    ],
    education: { title: 'Set a realistic sum insured', points: ['Consider rebuilding cost for the structure and replacement cost for contents.', 'Confirm whether flood, earthquake, and other location risks are included or excluded.'] },
    guide: {
      image: 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=1200&q=80',
      whyNeeded: 'Your home is often your largest lifetime asset. Property insurance shields both the physical structure and valuable contents (appliances, furniture, electronics) against fire, floods, earthquakes, and burglary.',
      planTypes: [
        { name: 'Bharat Griha Raksha (Structure)', meaning: 'Standardized IRDAI home building cover against fire and natural calamities.' },
        { name: 'Home Contents Cover', meaning: 'Ideal for tenants and owners to protect furniture, TVs, laptops, and valuables.' },
        { name: 'Comprehensive Building + Contents', meaning: 'Complete protection including temporary rent if home becomes uninhabitable.' },
      ],
      benefits: [
        'Low annual cost (often 0.05%–0.15% of building reconstruction value).',
        'Covers natural disasters (flood, storm, earthquake) plus fire & short-circuit damage.',
        'Optional burglary, public liability, and alternate accommodation cover.',
      ],
      risksWithout: [
        'Natural calamities or electrical fires can destroy decades of equity overnight.',
        'Even with a home loan, bank-bundled policies often only cover the loan balance, not contents.',
      ],
      facts: [
        { stat: 'IRDAI Standard', label: 'Bharat Griha Raksha policy framework' },
        { stat: 'Owners & Tenants', label: 'Separate structure vs contents options' },
        { stat: '1–10 Years', label: 'Flexible multi-year policy tenures' },
      ],
    },
  },
  sme: {
    title: 'SME Insurance',
    description: 'Review business risks based on your operations, inventory, people, and assets.',
    fields: [
      { name: 'business_type', label: 'Business type' },
      { name: 'industry_type', label: 'Industry' },
      { name: 'annual_turnover', label: 'Annual turnover (₹)', type: 'number' },
      { name: 'employee_count', label: 'Employees', type: 'number', step: 1 },
      { name: 'business_assets', label: 'Business assets (₹)', type: 'number', step: 1 },
      { name: 'fleet_size', label: 'Vehicles in fleet', type: 'number', step: 1 },
      { name: 'locations', label: 'Business locations', multiline: true, step: 1 },
      { name: 'annual_budget', label: 'Annual premium budget (₹)', type: 'number', step: 1 },
    ],
    education: { title: 'Business cover to consider', points: ['Depending on your operations, compare fire, marine, cyber, liability, professional indemnity, and employee health products.', 'A business risk survey and insurer underwriting are required to confirm limits and premium.'] },
    guide: {
      image: 'https://images.unsplash.com/photo-150767979998c-c73779587ccf?w=1200&q=80',
      whyNeeded: 'Small & Medium Enterprises run on tight working capital. One warehouse fire, transit damage, cyberattack, or employee injury claim can halt business operations permanently without commercial protection.',
      planTypes: [
        { name: 'Shopkeeper / Fire & Burglary', meaning: 'Protects office, retail inventory, machinery, and cash against fire or theft.' },
        { name: 'Marine / Transit Cover', meaning: 'Covers raw materials and finished goods while moving across India or abroad.' },
        { name: 'Workmen Compensation & Group Health', meaning: 'Protects employees and satisfies statutory employer obligations.' },
      ],
      benefits: [
        'Protects business continuity and working capital against unexpected physical or legal shocks.',
        'Premiums are deductible as legitimate business expenses.',
        'Enhances credibility with enterprise clients, banks, and supply-chain partners.',
      ],
      risksWithout: [
        'Inventory loss or machinery breakdown can wipe out operating cash flow.',
        'Customer data breaches or third-party lawsuits can result in severe legal penalties.',
      ],
      facts: [
        { stat: 'Business Continuity', label: 'Covers stock, machinery & transit' },
        { stat: 'Tax Deductible', label: 'Eligible as business operating expense' },
        { stat: 'Modular Cover', label: 'Tailored by turnover & headcount' },
      ],
    },
  },
  corporate: {
    title: 'Corporate Insurance',
    description: 'Assess employee benefits and enterprise operational cover for your organization.',
    fields: [
      { name: 'locations', label: 'Locations / countries' },
      { name: 'employee_count', label: 'Employee count', type: 'number' },
      { name: 'payroll', label: 'Annual payroll (₹)', type: 'number' },
      { name: 'existing_benefits', label: 'Existing employee benefits', multiline: true, step: 1 },
      { name: 'risk_exposure', label: 'Primary cover to explore', options: ['People', 'Group Life', 'Property', 'Cyber', 'Directors & Officers', 'Employee Compensation'], step: 1 },
      { name: 'annual_budget', label: 'Annual premium budget (₹)', type: 'number', step: 1 },
    ],
    education: { title: 'Plan around your workforce', points: ['Compare group health, group life, D&O, employee compensation, and property options.', 'Final benefits and pricing depend on workforce census, locations, claims, and insurer underwriting.'] },
    guide: {
      image: 'https://images.unsplash.com/photo-1497366754035-f200968a6e72?w=1200&q=80',
      whyNeeded: 'Enterprise organizations face both people-retention needs (Group Health & Term Life) and boardroom/cyber exposures (D&O Liability, Cyber Risk, Commercial Property).',
      planTypes: [
        { name: 'Group Medical Cover (GMC)', meaning: 'Cashless healthcare for employees and dependents with day-1 pre-existing coverage.' },
        { name: 'Directors & Officers (D&O)', meaning: 'Protects company leadership against regulatory, shareholder, or governance claims.' },
        { name: 'Enterprise Cyber Insurance', meaning: 'Covers ransomware response, data breach notification, and business interruption.' },
      ],
      benefits: [
        'Boosts talent retention with comprehensive employee health & term life perks.',
        'Shields corporate balance sheets from large cyber, property, or liability lawsuits.',
      ],
      risksWithout: [
        'Uninsured cyber incidents or D&O claims can create massive financial and reputational damage.',
        'Lack of competitive employee health benefits increases workforce attrition.',
      ],
      facts: [
        { stat: 'Day-1 Cover', label: 'Available in corporate group health plans' },
        { stat: 'Cyber + D&O', label: 'Fastest-growing enterprise risk lines' },
        { stat: 'Custom Underwriting', label: 'Priced on workforce census & claims' },
      ],
    },
  },
};

const InsuranceJourneyPage: React.FC = () => {
  const { category = 'health' } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const config = JOURNEY_CONFIG[category];
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<Record<string, FormValue>>({});
  const [result, setResult] = useState<JourneyResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const steps = ['Your requirements', 'Additional details', 'Before you compare'];
  const visibleFields = config?.fields.filter((field) => (field.step ?? 0) === step) || [];
  const policyId = searchParams.get('policyId');

  useEffect(() => {
    const initial = (location.state as { initialValues?: Record<string, FormValue> } | null)?.initialValues || {};
    setForm({ ...initial, ...(policyId ? { policy_id: Number(policyId) } : {}) });
    setResult(null);
    setError('');
    setStep(0);
  }, [category, location.state, policyId]);

  const handleChange = (field: FormField, value: unknown) => {
    let normalized: FormValue;
    if (field.type === 'number') normalized = value === '' ? '' : Number(value);
    else if (field.type === 'boolean') normalized = value === 'Yes' || value === true;
    else normalized = value as FormValue;
    setForm((current) => ({ ...current, [field.name]: normalized }));
  };

  const submit = async () => {
    if (!config) return;
    const payload: Record<string, unknown> = { ...form };
    Object.keys(payload).forEach((key) => {
      if (payload[key] === '') delete payload[key];
    });
    if (typeof payload.traveler_ages === 'string') {
      const ages = payload.traveler_ages.split(',').map((age) => Number(age.trim()));
      if (ages.some((age) => !Number.isInteger(age) || age < 0 || age > 120)) {
        setError('Enter traveler ages as comma-separated whole numbers from 0 to 120.');
        return;
      }
      payload.traveler_ages = ages;
    }

    try {
      setLoading(true);
      setError('');
      const response = await client.post(`/api/journeys/${category}`, payload);
      setResult(response.data);
    } catch (err: any) {
      const detail = err.response?.data?.detail;
      setError(typeof detail === 'string' ? detail : 'Unable to generate recommendations. Check the entered details and try again.');
    } finally {
      setLoading(false);
    }
  };

  if (!config) {
    return <Layout><Alert severity="error">This insurance journey is not available.</Alert></Layout>;
  }

  return (
    <Layout>
      <Box sx={{ maxWidth: 1100, mx: 'auto' }}>
        {/* Category Visual Header */}
        <Box
          sx={{
            position: 'relative',
            borderRadius: 3,
            overflow: 'hidden',
            mb: 3.5,
            minHeight: 170,
            display: 'flex',
            alignItems: 'center',
            color: 'white',
            background: `linear-gradient(95deg, rgba(15,23,42,0.92) 0%, rgba(15,23,42,0.68) 65%, rgba(15,23,42,0.35) 100%), url(${config.guide.image}) center/cover`,
          }}
        >
          <Box sx={{ p: { xs: 2.5, md: 3.5 } }}>
            <Chip label="GUIDED INSURANCE ADVISORY" size="small" sx={{ bgcolor: 'rgba(255,255,255,0.16)', color: 'white', fontWeight: 700, mb: 1 }} />
            <Typography variant="h4" fontWeight={800}>{config.title}</Typography>
            <Typography variant="body1" sx={{ mt: 0.75, color: 'rgba(255,255,255,0.88)', maxWidth: 640 }}>
              {config.description}
            </Typography>
          </Box>
        </Box>

        {policyId && (
          <Alert severity="info" sx={{ mb: 3 }}>
            This journey is tailored to the product type you selected. Your answers help compare matching options; they do not create an insurer quote.
          </Alert>
        )}

        {/* Stepper + Form */}
        <Stepper activeStep={step} sx={{ mb: 3 }}>
          {steps.map((label) => <Step key={label}><StepLabel>{label}</StepLabel></Step>)}
        </Stepper>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        {step < 2 ? (
          <Card variant="outlined" sx={{ mb: 4 }}>
            <CardContent sx={{ p: { xs: 2.5, md: 3.5 } }}>
              <Grid container spacing={2.5}>
                {visibleFields.map((field) => {
                  const value = form[field.name] ?? (field.multiple ? [] : '');
                  return (
                    <Grid item xs={12} sm={field.multiline ? 12 : 6} key={field.name}>
                      <TextField
                        fullWidth
                        label={field.label}
                        type={field.type === 'number' ? 'number' : 'text'}
                        select={Boolean(field.options)}
                        multiline={field.multiline}
                        minRows={field.multiline ? 2 : undefined}
                        SelectProps={field.multiple ? { multiple: true } : undefined}
                        value={value}
                        inputProps={field.type === 'number' ? { min: field.minimum ?? 0, max: field.maximum, step: field.step === 1 ? 1 : 'any' } : undefined}
                        onChange={(event) => handleChange(field, event.target.value)}
                      >
                        {field.type === 'boolean' ? (
                          [<MenuItem key="yes" value="Yes">Yes</MenuItem>, <MenuItem key="no" value="No">No</MenuItem>]
                        ) : field.options?.map((option) => <MenuItem key={option} value={option}>{option}</MenuItem>)}
                      </TextField>
                    </Grid>
                  );
                })}
              </Grid>
              <Box sx={{ mt: 3, display: 'flex', justifyContent: 'space-between' }}>
                <Button disabled={step === 0} onClick={() => setStep(step - 1)}>Back</Button>
                <Button variant="contained" onClick={() => setStep(step + 1)}>Continue</Button>
              </Box>
            </CardContent>
          </Card>
        ) : (
          <Card variant="outlined" sx={{ mb: 4 }}>
            <CardContent sx={{ p: { xs: 2.5, md: 3.5 } }}>
              <Typography variant="h5" fontWeight={700}>{config.education.title}</Typography>
              {config.education.points.map((point) => (
                <Typography key={point} color="text.secondary" sx={{ mt: 1.5, lineHeight: 1.7 }}>{point}</Typography>
              ))}
              <Box sx={{ mt: 3, display: 'flex', justifyContent: 'space-between' }}>
                <Button onClick={() => setStep(1)}>Back</Button>
                <Button variant="contained" onClick={submit} disabled={loading}>
                  {loading ? <CircularProgress size={22} color="inherit" /> : 'Show matching policies'}
                </Button>
              </Box>
            </CardContent>
          </Card>
        )}

        {result && (
          <Box sx={{ mb: 5 }}>
            <Typography variant="h5" fontWeight={800} gutterBottom>Matching policies</Typography>
            {result.recommendations.length === 0 ? (
              <Alert severity="info">
                No exact match is available in the current catalogue. Try a broader category or review the selected product type.
              </Alert>
            ) : (
              <Grid container spacing={2.5}>
                {result.recommendations.slice(0, 6).map((policy) => (
                  <Grid item xs={12} md={6} key={policy.policy_id}>
                    <Card variant="outlined" sx={{ height: '100%' }}>
                      <CardContent>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2 }}>
                          <Typography variant="h6" fontWeight={700}>{policy.policy_name}</Typography>
                          <Chip label={`${Math.round(policy.final_score * 100)}% match`} color="primary" />
                        </Box>
                        <Typography color="text.secondary">{policy.provider} · {policy.subcategory || policy.category}</Typography>
                        <Typography fontWeight={600} sx={{ mt: 1 }}>Catalogue premium: ₹{policy.premium.toLocaleString('en-IN')}</Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>{policy.explanation}</Typography>
                        <Button variant="outlined" size="small" sx={{ mt: 2 }} onClick={() => navigate(`/policies/${policy.policy_id}`)}>
                          Review policy details
                        </Button>
                      </CardContent>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            )}
          </Box>
        )}

        {/* ── Category Knowledge & Advisory Guide (Always Visible Below Form) ── */}
        <Divider sx={{ my: 4 }} />

        <Box sx={{ mb: 4 }}>
          <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
            <InfoOutlinedIcon color="primary" />
            <Typography variant="h5" fontWeight={800}>
              Complete Guide: Understanding {config.title}
            </Typography>
          </Stack>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Everything a first-time buyer should know — what it means, plan types, key benefits, and risks of staying uninsured.
          </Typography>

          {/* Industry Facts Row */}
          <Grid container spacing={2} sx={{ mb: 3 }}>
            {config.guide.facts.map((fact) => (
              <Grid item xs={12} sm={4} key={fact.label}>
                <Paper
                  variant="outlined"
                  sx={{
                    p: 2,
                    borderRadius: 2.5,
                    bgcolor: (theme) => alpha(theme.palette.primary.main, 0.04),
                  }}
                >
                  <Typography variant="h6" fontWeight={800} color="primary.main">{fact.stat}</Typography>
                  <Typography variant="caption" color="text.secondary" fontWeight={600}>{fact.label}</Typography>
                </Paper>
              </Grid>
            ))}
          </Grid>

          {/* Why Needed */}
          <Card variant="outlined" sx={{ mb: 3 }}>
            <CardContent sx={{ p: 2.5 }}>
              <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
                <VerifiedUserOutlinedIcon color="primary" fontSize="small" />
                <Typography variant="subtitle1" fontWeight={800}>Why {config.title} Matters</Typography>
              </Stack>
              <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.7 }}>
                {config.guide.whyNeeded}
              </Typography>
            </CardContent>
          </Card>

          {/* Plan Types & Coverage */}
          <Card variant="outlined" sx={{ mb: 3 }}>
            <CardContent sx={{ p: 2.5 }}>
              <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
                <CategoryOutlinedIcon color="primary" fontSize="small" />
                <Typography variant="subtitle1" fontWeight={800}>Types of Plans & What They Cover</Typography>
              </Stack>
              <Grid container spacing={2}>
                {config.guide.planTypes.map((pt) => (
                  <Grid item xs={12} sm={6} key={pt.name}>
                    <Box sx={{ p: 1.75, borderRadius: 2, border: '1px solid', borderColor: 'divider', height: '100%' }}>
                      <Typography variant="subtitle2" fontWeight={700} color="primary.main">{pt.name}</Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, lineHeight: 1.55 }}>
                        {pt.meaning}
                      </Typography>
                    </Box>
                  </Grid>
                ))}
              </Grid>
            </CardContent>
          </Card>

          {/* Benefits vs Risks of Not Having It */}
          <Grid container spacing={2.5}>
            <Grid item xs={12} md={6}>
              <Card variant="outlined" sx={{ height: '100%', borderColor: 'success.light' }}>
                <CardContent sx={{ p: 2.5 }}>
                  <Typography variant="subtitle1" fontWeight={800} color="success.main" gutterBottom>
                    Key Benefits of Buying Early
                  </Typography>
                  <List disablePadding>
                    {config.guide.benefits.map((b, i) => (
                      <ListItem key={i} disableGutters sx={{ alignItems: 'flex-start', py: 0.6 }}>
                        <ListItemIcon sx={{ minWidth: 28, mt: 0.3 }}>
                          <CheckCircleOutlineIcon color="success" fontSize="small" />
                        </ListItemIcon>
                        <ListItemText primary={b} primaryTypographyProps={{ variant: 'body2', lineHeight: 1.55 }} />
                      </ListItem>
                    ))}
                  </List>
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} md={6}>
              <Card variant="outlined" sx={{ height: '100%', borderColor: 'error.light' }}>
                <CardContent sx={{ p: 2.5 }}>
                  <Typography variant="subtitle1" fontWeight={800} color="error.main" gutterBottom>
                    Disadvantages & Risks of Not Having Cover
                  </Typography>
                  <List disablePadding>
                    {config.guide.risksWithout.map((r, i) => (
                      <ListItem key={i} disableGutters sx={{ alignItems: 'flex-start', py: 0.6 }}>
                        <ListItemIcon sx={{ minWidth: 28, mt: 0.3 }}>
                          <WarningAmberOutlinedIcon color="error" fontSize="small" />
                        </ListItemIcon>
                        <ListItemText primary={r} primaryTypographyProps={{ variant: 'body2', lineHeight: 1.55 }} />
                      </ListItem>
                    ))}
                  </List>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </Box>
      </Box>
    </Layout>
  );
};

export default InsuranceJourneyPage;
