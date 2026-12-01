import React, { useEffect, useState } from 'react';
import {
  Grid, Typography, TextField, Button, MenuItem,
  Select, FormControl, InputLabel, Box, Alert, Divider,
  Dialog, DialogTitle, DialogContent, DialogActions, Checkbox, FormControlLabel,
  Paper, FormGroup
} from '@mui/material';
import SaveIcon from '@mui/icons-material/Save';
import PrivacyTipIcon from '@mui/icons-material/PrivacyTip';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import AccountBalanceIcon from '@mui/icons-material/AccountBalance';
import FamilyRestroomIcon from '@mui/icons-material/FamilyRestroom';
import LocalHospitalIcon from '@mui/icons-material/LocalHospital';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import Layout from '../components/Layout/Navbar';
import { userApi } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { TRANSLATIONS } from '../utils/translations';

const USER_TYPES = ['Individual Customer', 'Family Customer', 'Corporate Customer', 'SME Customer'];
const LOCATION_TIERS = ['Metro', 'Urban', 'Semi Urban', 'Rural'];
const GENDER_OPTIONS = ['Male', 'Female', 'Other'];
const MARITAL_OPTIONS = ['Single', 'Married', 'Divorced', 'Widowed'];
const RISK_OPTIONS = ['Low', 'Medium', 'High'];

const GOALS = [
  'Family Protection',
  'Wealth Creation',
  'Retirement Planning',
  'Child Education',
  'Tax Saving',
  'Health Protection',
  'Vehicle Protection',
  'Travel Protection',
  'Business Protection',
];

const MEDICAL_CONDITIONS_LIST = [
  'Diabetes',
  'Hypertension',
  'Asthma',
  'Heart Disease',
  'Cancer History',
  'Kidney Disease',
  'Stroke',
];
const OPTION_LABEL_KEYS: Record<string, keyof typeof TRANSLATIONS.en> = {
  'Individual Customer': 'userTypeIndividual',
  'Family Customer': 'userTypeFamily',
  Customer: 'userTypeCustomer',
  'Corporate Customer': 'userTypeCorporate',
  'SME Customer': 'userTypeSme',
  'Insurance Company Admin': 'userTypeInsurerAdmin',
  'Super Admin': 'userTypeSuperAdmin',
  Metro: 'locationMetro',
  Urban: 'locationUrban',
  'Semi Urban': 'locationSemiUrban',
  Rural: 'locationRural',
  Male: 'genderMale',
  Female: 'genderFemale',
  Other: 'genderOther',
  Single: 'maritalSingle',
  Married: 'maritalMarried',
  Divorced: 'maritalDivorced',
  Widowed: 'maritalWidowed',
  Low: 'riskLow',
  Medium: 'riskMedium',
  High: 'riskHigh',
  'Family Protection': 'goalFamilyProtection',
  'Wealth Creation': 'goalWealthCreation',
  'Retirement Planning': 'goalRetirementPlanning',
  'Child Education': 'goalChildEducation',
  'Tax Saving': 'goalTaxSaving',
  'Health Protection': 'goalHealthProtection',
  'Vehicle Protection': 'goalVehicleProtection',
  'Travel Protection': 'goalTravelProtection',
  'Business Protection': 'goalBusinessProtection',
  Diabetes: 'conditionDiabetes',
  Hypertension: 'conditionHypertension',
  Asthma: 'conditionAsthma',
  'Heart Disease': 'conditionHeart',
  'Cancer History': 'conditionCancer',
  'Kidney Disease': 'conditionKidney',
  Stroke: 'conditionStroke',
};

const ProfilePage: React.FC = () => {
  const { user, refreshUser, t } = useAuth();
  const [form, setForm] = useState({
    full_name: '',
    age: '',
    gender: '',
    marital_status: '',
    location_tier: 'Urban',
    country: '',
    state: '',
    city: '',
    user_type: 'Individual Customer',
    annual_income: '',
    monthly_expenses: '',
    monthly_emi: '',
    outstanding_loans: '',
    savings: '',
    existing_investments: '',
    spouse_count: '0',
    children_count: '0',
    parent_dependents: '0',
    existing_life_cover: '',
    existing_health_cover: '',
    existing_motor_cover: '',
    existing_corporate_benefits: '',
    industry_type: '',
    annual_turnover: '',
    employee_count: '',
    business_assets: '',
    fleet_size: '',
    business_location: '',
    education_years: '15',
    risk_appetite: 'Medium',
    insurance_goals: 'Family Protection',
    medical_conditions: '',
    bmi: '',
    smoker: '',
    alcohol_use: '',
    family_history: '',
    existing_policies: '',
  });

  const [medicalChecklist, setMedicalChecklist] = useState<Record<string, boolean>>({});
  const [otherMedical, setOtherMedical] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  // Consent dialog state
  const [consentOpen, setConsentOpen] = useState(false);
  const [consentChecked, setConsentChecked] = useState(false);

  useEffect(() => {
    if (user) {
      setForm({
        full_name: user.full_name || '',
        age: String(user.age || ''),
        gender: user.gender || '',
        marital_status: user.marital_status || '',
        location_tier: user.location_tier || 'Urban',
        country: user.country || '',
        state: user.state || '',
        city: user.city || '',
        user_type: USER_TYPES.includes(user.user_type || '') ? user.user_type! : 'Individual Customer',
        annual_income: String(user.annual_income || ''),
        monthly_expenses: String(user.monthly_expenses || ''),
        monthly_emi: String(user.monthly_emi || ''),
        outstanding_loans: String(user.outstanding_loans || ''),
        savings: String(user.savings || ''),
        existing_investments: String(user.existing_investments || ''),
        spouse_count: String(user.spouse_count || 0),
        children_count: String(user.children_count || 0),
        parent_dependents: String(user.parent_dependents || 0),
        existing_life_cover: String(user.existing_life_cover || ''),
        existing_health_cover: String(user.existing_health_cover || ''),
        existing_motor_cover: user.existing_motor_cover || '',
        existing_corporate_benefits: user.existing_corporate_benefits || '',
        industry_type: user.industry_type || '',
        annual_turnover: String(user.annual_turnover || ''),
        employee_count: String(user.employee_count || ''),
        business_assets: String(user.business_assets || ''),
        fleet_size: String(user.fleet_size || ''),
        business_location: user.business_location || '',
        education_years: String(user.education_years || 15),
        risk_appetite: user.risk_appetite || 'Medium',
        insurance_goals: user.insurance_goals || 'Family Protection',
        medical_conditions: user.medical_conditions || '',
        bmi: user.bmi == null ? '' : String(user.bmi),
        smoker: user.smoker == null ? '' : String(user.smoker),
        alcohol_use: user.alcohol_use == null ? '' : String(user.alcohol_use),
        family_history: user.family_history == null ? '' : String(user.family_history),
        existing_policies: user.existing_policies || '',
      });

      // Parse medical conditions into checkboxes
      const medLower = (user.medical_conditions || '').toLowerCase();
      const initialChecks: Record<string, boolean> = {};
      const structuredConditions: Record<string, keyof typeof user> = {
        Diabetes: 'diabetes',
        Hypertension: 'hypertension',
        Asthma: 'asthma',
        'Heart Disease': 'heart_disease',
        'Cancer History': 'cancer_history',
        'Kidney Disease': 'kidney_disease',
        Stroke: 'stroke_history',
      };
      MEDICAL_CONDITIONS_LIST.forEach((c) => {
        initialChecks[c] = Boolean(user[structuredConditions[c]]) || medLower.includes(c.toLowerCase());
      });
      setMedicalChecklist(initialChecks);
    }
  }, [user]);

  const handleChange = (field: string) => (e: any) =>
    setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleMedicalToggle = (condition: string) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setMedicalChecklist((prev) => ({ ...prev, [condition]: e.target.checked }));
  };

  const handleSaveClick = (e: React.FormEvent) => {
    e.preventDefault();
    setConsentChecked(false);
    setConsentOpen(true);
  };

  const handleConfirmedSave = async () => {
    setConsentOpen(false);
    setLoading(true);
    setSuccess('');
    setError('');

    // Compile medical conditions
    const selected = Object.keys(medicalChecklist).filter((k) => medicalChecklist[k]);
    if (otherMedical.trim()) {
      selected.push(otherMedical.trim());
    }
    const compiledMedical = selected.join(', ');

    const totalDependents =
      (Number(form.spouse_count) || 0) +
      (Number(form.children_count) || 0) +
      (Number(form.parent_dependents) || 0);

    try {
      await userApi.updateProfile({
        full_name: form.full_name,
        age: form.age ? Number(form.age) : undefined,
        gender: form.gender || undefined,
        marital_status: form.marital_status || undefined,
        location_tier: form.location_tier as any,
        country: form.country || undefined,
        state: form.state || undefined,
        city: form.city || undefined,
        user_type: form.user_type as any,
        annual_income: form.annual_income ? Number(form.annual_income) : undefined,
        monthly_expenses: form.monthly_expenses ? Number(form.monthly_expenses) : undefined,
        monthly_emi: form.monthly_emi ? Number(form.monthly_emi) : undefined,
        outstanding_loans: form.outstanding_loans ? Number(form.outstanding_loans) : undefined,
        savings: form.savings ? Number(form.savings) : undefined,
        existing_investments: form.existing_investments ? Number(form.existing_investments) : undefined,
        spouse_count: Number(form.spouse_count) || 0,
        children_count: Number(form.children_count) || 0,
        parent_dependents: Number(form.parent_dependents) || 0,
        dependents: totalDependents,
        existing_life_cover: form.existing_life_cover ? Number(form.existing_life_cover) : undefined,
        existing_health_cover: form.existing_health_cover ? Number(form.existing_health_cover) : undefined,
        existing_motor_cover: form.existing_motor_cover || undefined,
        existing_corporate_benefits: form.existing_corporate_benefits || undefined,
        industry_type: form.industry_type || undefined,
        annual_turnover: form.annual_turnover ? Number(form.annual_turnover) : undefined,
        employee_count: form.employee_count ? Number(form.employee_count) : undefined,
        business_assets: form.business_assets ? Number(form.business_assets) : undefined,
        fleet_size: form.fleet_size ? Number(form.fleet_size) : undefined,
        business_location: form.business_location || undefined,
        education_years: form.education_years ? Number(form.education_years) : undefined,
        risk_appetite: form.risk_appetite as any,
        insurance_goals: form.insurance_goals || undefined,
        medical_conditions: compiledMedical || undefined,
        bmi: form.bmi ? Number(form.bmi) : undefined,
        smoker: form.smoker === '' ? undefined : form.smoker === 'true',
        alcohol_use: form.alcohol_use === '' ? undefined : form.alcohol_use === 'true',
        family_history: form.family_history === '' ? undefined : form.family_history === 'true',
        diabetes: Boolean(medicalChecklist.Diabetes),
        hypertension: Boolean(medicalChecklist.Hypertension),
        asthma: Boolean(medicalChecklist.Asthma),
        heart_disease: Boolean(medicalChecklist['Heart Disease']),
        cancer_history: Boolean(medicalChecklist['Cancer History']),
        kidney_disease: Boolean(medicalChecklist['Kidney Disease']),
        stroke_history: Boolean(medicalChecklist.Stroke),
        existing_policies: form.existing_policies || undefined,
      });

      await refreshUser();
      setSuccess(t.profileSaved);
    } catch (err: any) {
      setError(err.response?.data?.detail || t.profileSaveError);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout>
      <Box mb={3}>
        <Typography variant="h5" fontWeight={800} color="primary.main">
          {t.profileTitle}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {t.profileSubtitle}
        </Typography>
      </Box>

      {success && <Alert severity="success" sx={{ mb: 3 }}>{success}</Alert>}
      {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

      <Paper elevation={1} sx={{ p: { xs: 2.5, md: 4 }, borderRadius: 3 }}>
        <Box component="form" onSubmit={handleSaveClick}>
          {/* User Type Selector */}
          <Box display="flex" alignItems="center" gap={1.5} mb={2.5}>
            <ShieldOutlinedIcon color="primary" />
            <Typography variant="subtitle1" fontWeight={700} color="primary.main">
              {t.customerType}
            </Typography>
          </Box>
          <Grid container spacing={2.5} sx={{ mb: 3 }}>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>{t.customerType}</InputLabel>
                <Select value={form.user_type} label={t.customerType} onChange={handleChange('user_type')}>
                  {USER_TYPES.map((u) => (
                    <MenuItem key={u} value={u}>
                      {t[OPTION_LABEL_KEYS[u]]}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>{t.insuranceGoal}</InputLabel>
                <Select value={form.insurance_goals} label={t.insuranceGoal} onChange={handleChange('insurance_goals')}>
                  {GOALS.map((g) => (
                    <MenuItem key={g} value={g}>
                      {t[OPTION_LABEL_KEYS[g]]}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
          </Grid>

          <Divider sx={{ my: 3 }} />

          {/* Section 1: Personal Demographics */}
          <Box display="flex" alignItems="center" gap={1.5} mb={2.5}>
            <PersonOutlineIcon color="primary" />
            <Typography variant="subtitle1" fontWeight={700}>
              {t.personalInfo}
            </Typography>
          </Box>
          <Grid container spacing={2.5} sx={{ mb: 3 }}>
            <Grid item xs={12} sm={6}>
              <TextField fullWidth label={t.fullName} value={form.full_name} onChange={handleChange('full_name')} />
            </Grid>
            <Grid item xs={6} sm={3}>
              <TextField
                fullWidth
                label={t.age}
                type="number"
                value={form.age}
                onChange={handleChange('age')}
                inputProps={{ min: 18, max: 100 }}
              />
            </Grid>
            <Grid item xs={6} sm={3}>
              <FormControl fullWidth>
                <InputLabel>{t.gender}</InputLabel>
                <Select value={form.gender} label={t.gender} onChange={handleChange('gender')}>
                  {GENDER_OPTIONS.map((g) => (
                    <MenuItem key={g} value={g}>
                      {t[OPTION_LABEL_KEYS[g]]}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={6} sm={4}>
              <FormControl fullWidth>
                <InputLabel>{t.maritalStatus}</InputLabel>
                <Select value={form.marital_status} label={t.maritalStatus} onChange={handleChange('marital_status')}>
                  {MARITAL_OPTIONS.map((m) => (
                    <MenuItem key={m} value={m}>
                      {m}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={6} sm={4}>
              <FormControl fullWidth>
                <InputLabel>{t.locationTier}</InputLabel>
                <Select value={form.location_tier} label={t.locationTier} onChange={handleChange('location_tier')}>
                  {LOCATION_TIERS.map((tier) => (
                    <MenuItem key={tier} value={tier}>
                      {t[OPTION_LABEL_KEYS[tier]]}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField fullWidth label={t.country} value={form.country} onChange={handleChange('country')} />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField fullWidth label={t.state} value={form.state} onChange={handleChange('state')} />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField fullWidth label={t.city} value={form.city} onChange={handleChange('city')} />
            </Grid>
          </Grid>

          <Divider sx={{ my: 3 }} />

          {/* Section 2: Financial Information */}
          <Box display="flex" alignItems="center" gap={1.5} mb={2.5}>
            <AccountBalanceIcon color="primary" />
            <Typography variant="subtitle1" fontWeight={700}>
              {t.financialInfo}
            </Typography>
          </Box>
          <Grid container spacing={2.5} sx={{ mb: 3 }}>
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                label={t.annualIncome}
                type="number"
                value={form.annual_income}
                onChange={handleChange('annual_income')}
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                label={t.monthlyExpenses}
                type="number"
                value={form.monthly_expenses}
                onChange={handleChange('monthly_expenses')}
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                label={t.monthlyEmi}
                type="number"
                value={form.monthly_emi}
                onChange={handleChange('monthly_emi')}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label={t.outstandingLoans}
                type="number"
                value={form.outstanding_loans}
                onChange={handleChange('outstanding_loans')}
                helperText={t.existingLoansHelp}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label={t.savings}
                type="number"
                value={form.savings}
                onChange={handleChange('savings')}
                helperText={t.savingsHelp}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label={t.existingInvestments}
                type="number"
                value={form.existing_investments}
                onChange={handleChange('existing_investments')}
                helperText={t.existingInvestmentsHelp}
              />
            </Grid>
          </Grid>

          {(form.user_type === 'SME Customer' || form.user_type === 'Corporate Customer') && (
            <>
              <Divider sx={{ my: 3 }} />
              <Typography variant="subtitle1" fontWeight={700} color="primary.main" sx={{ mb: 2 }}>
                {t.businessProfile}
              </Typography>
              <Grid container spacing={2.5} sx={{ mb: 3 }}>
                <Grid item xs={12} sm={6}>
                  <TextField fullWidth label={t.industryType} value={form.industry_type} onChange={handleChange('industry_type')} />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField fullWidth label={t.businessLocation} value={form.business_location} onChange={handleChange('business_location')} />
                </Grid>
                <Grid item xs={12} sm={4}>
                  <TextField fullWidth label={t.annualTurnover} type="number" value={form.annual_turnover} onChange={handleChange('annual_turnover')} />
                </Grid>
                <Grid item xs={12} sm={4}>
                  <TextField fullWidth label={t.employeeCount} type="number" value={form.employee_count} onChange={handleChange('employee_count')} />
                </Grid>
                <Grid item xs={12} sm={4}>
                  <TextField fullWidth label={t.businessAssets} type="number" value={form.business_assets} onChange={handleChange('business_assets')} />
                </Grid>
                <Grid item xs={12} sm={4}>
                  <TextField fullWidth label={t.fleetSize} type="number" value={form.fleet_size} onChange={handleChange('fleet_size')} />
                </Grid>
              </Grid>
            </>
          )}

          <Divider sx={{ my: 3 }} />

          {/* Section 3: Family & Dependents */}
          <Box display="flex" alignItems="center" gap={1.5} mb={2.5}>
            <FamilyRestroomIcon color="primary" />
            <Typography variant="subtitle1" fontWeight={700}>
              {t.familyInfo}
            </Typography>
          </Box>
          <Grid container spacing={2.5} sx={{ mb: 3 }}>
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                label={t.spouseCount}
                type="number"
                value={form.spouse_count}
                onChange={handleChange('spouse_count')}
                inputProps={{ min: 0, max: 1 }}
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                label={t.educationYears}
                type="number"
                value={form.education_years}
                onChange={handleChange('education_years')}
                inputProps={{ min: 0, max: 50 }}
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                label={t.childrenCount}
                type="number"
                value={form.children_count}
                onChange={handleChange('children_count')}
                inputProps={{ min: 0, max: 10 }}
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                label={t.parentDependents}
                type="number"
                value={form.parent_dependents}
                onChange={handleChange('parent_dependents')}
                inputProps={{ min: 0, max: 10 }}
              />
            </Grid>
          </Grid>

          <Divider sx={{ my: 3 }} />

          {/* Section 4: Existing Insurance Portfolio */}
          <Box display="flex" alignItems="center" gap={1.5} mb={2.5}>
            <ShieldOutlinedIcon color="primary" />
            <Typography variant="subtitle1" fontWeight={700}>
              {t.insuranceInfo}
            </Typography>
          </Box>
          <Grid container spacing={2.5} sx={{ mb: 3 }}>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label={t.existingLifeCover}
                type="number"
                value={form.existing_life_cover}
                onChange={handleChange('existing_life_cover')}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label={t.existingHealthCover}
                type="number"
                value={form.existing_health_cover}
                onChange={handleChange('existing_health_cover')}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>{t.riskAppetite}</InputLabel>
                <Select value={form.risk_appetite} label={t.riskAppetite} onChange={handleChange('risk_appetite')}>
                  {RISK_OPTIONS.map((r) => (
                    <MenuItem key={r} value={r}>
                      {t[OPTION_LABEL_KEYS[r]]}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label={t.existingCorporateBenefits}
                value={form.existing_corporate_benefits}
                onChange={handleChange('existing_corporate_benefits')}
                placeholder={t.groupHealthPlaceholder}
              />
            </Grid>
          </Grid>

          <Divider sx={{ my: 3 }} />

          {/* Section 5: Medical History */}
          <Box display="flex" alignItems="center" gap={1.5} mb={2.5}>
            <LocalHospitalIcon color="primary" />
            <Typography variant="subtitle1" fontWeight={700}>
              {t.medicalInfo}
            </Typography>
          </Box>
          <FormGroup row sx={{ mb: 2 }}>
            <Grid container spacing={1}>
              {MEDICAL_CONDITIONS_LIST.map((condition) => (
                <Grid item xs={12} sm={4} key={condition}>
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={Boolean(medicalChecklist[condition])}
                        onChange={handleMedicalToggle(condition)}
                        color="error"
                      />
                    }
                    label={t[OPTION_LABEL_KEYS[condition]]}
                  />
                </Grid>
              ))}
            </Grid>
          </FormGroup>
          <TextField
            fullWidth
            label={t.otherMedicalConditions}
            value={otherMedical}
            onChange={(e) => setOtherMedical(e.target.value)}
            placeholder={t.otherMedicalPlaceholder}
            sx={{ mb: 3 }}
          />

          <Grid container spacing={2.5} sx={{ mb: 3 }}>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label={t.bmi}
                type="number"
                value={form.bmi}
                onChange={handleChange('bmi')}
                inputProps={{ min: 10, max: 80, step: 0.1 }}
                helperText={t.bmiHelp}
              />
            </Grid>
            {([
              ['smoker', 'smoking'],
              ['alcohol_use', 'alcoholUse'],
              ['family_history', 'familyHistory'],
            ] as const).map(([field, labelKey]) => (
              <Grid item xs={12} sm={6} key={field}>
                <TextField
                  select
                  fullWidth
                  label={t[labelKey]}
                  value={form[field]}
                  onChange={handleChange(field)}
                >
                  <MenuItem value="">{t.notAvailable}</MenuItem>
                  <MenuItem value="true">{t.yes}</MenuItem>
                  <MenuItem value="false">{t.no}</MenuItem>
                </TextField>
              </Grid>
            ))}
          </Grid>

          <Box display="flex" justifyContent="flex-end">
            <Button
              type="submit"
              variant="contained"
              size="large"
              startIcon={<SaveIcon />}
              disabled={loading}
              sx={{ px: 4, py: 1.2, fontWeight: 700, borderRadius: 2 }}
            >
              {t.saveProfile}
            </Button>
          </Box>
        </Box>
      </Paper>

      {/* Consent Dialog */}
      <Dialog open={consentOpen} onClose={() => setConsentOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <PrivacyTipIcon color="primary" />
          {t.consentTitle}
        </DialogTitle>
        <DialogContent dividers>
          <Typography variant="body2" paragraph>
            {t.consentDescription}
          </Typography>
          <FormControlLabel
            control={
              <Checkbox
                checked={consentChecked}
                onChange={(e) => setConsentChecked(e.target.checked)}
                color="primary"
              />
            }
            label={
              <Typography variant="body2" fontWeight={600}>
                {t.consentConfirmation}
              </Typography>
            }
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConsentOpen(false)}>
            {t.cancel}
          </Button>
          <Button variant="contained" disabled={!consentChecked || loading} onClick={handleConfirmedSave}>
            {t.agreeAndSave}
          </Button>
        </DialogActions>
      </Dialog>
    </Layout>
  );
};

export default ProfilePage;
