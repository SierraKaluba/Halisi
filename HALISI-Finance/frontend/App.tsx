import React, { useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Button } from './src/components/Button';
import { Card } from './src/components/Card';
import { CameraCapture } from './src/components/CameraCapture';
import { QuestionCard } from './src/components/QuestionCard';
import { RiskBadge } from './src/components/RiskBadge';
import { QUESTIONS } from './src/data/questionnaire';
import { addProject, addRequest, getProjects, getRequests, LoanRequest, Project } from './src/storage/local';
import { getCredentials, saveCredentials } from './src/storage/secure';
import { assessCredit, enroll, setMockScenario, verify, CreditResult } from './src/services/halisi';
import { prepareImage } from './src/utils/image';
import { addRemoteProject, addRemoteRequest, createProfile, getRemoteProjects, getRemoteRequests } from './src/services/backend';

type Screen =
  | 'welcome' | 'signup' | 'enrollmentIntro' | 'cameraAccess' | 'enrolling' | 'enrollmentError'
  | 'home' | 'project' | 'verificationIntro' | 'verifying' | 'verificationError'
  | 'assessmentDetails' | 'questionnaire' | 'assessing' | 'assessmentError' | 'result' | 'requests' | 'webDemo';

const WARNING = 'Prototype : évaluation indicative. Ce résultat ne constitue pas une offre ni une décision de financement.';
const money = (value: number) => new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(value) + ' $';
// Le mode mock permet de montrer tout le parcours sans clé fournisseur ni réseau.
const mockMode = (process.env.EXPO_PUBLIC_USE_MOCK || 'true').toLowerCase() !== 'false';
// Le backend ne sert qu'à persister les profils, projets et demandes du prototype.
const backendMode = (process.env.EXPO_PUBLIC_USE_BACKEND || 'false').toLowerCase() === 'true';

const introPages = [
  { number: '01', label: 'BIENVENUE', title: 'Un projet. Une prochaine étape.', body: 'Donnez à votre idée étudiante les moyens de prendre forme.', points: ['Présentez votre projet', 'Préparez votre demande'] },
  { number: '02', label: 'VOTRE PROJET', title: 'Donnez forme à votre idée.', body: 'Décrivez ce que vous voulez réaliser et le financement nécessaire.', points: ['Un projet clair', 'Un montant adapté'] },
  { number: '03', label: 'VÉRIFICATION', title: 'Vérifiez votre identité.', body: 'Un selfie permet de sécuriser votre parcours de demande.', points: ['Une capture rapide', 'Vos données restent protégées'] },
];

export default function App() {
  const [screen, setScreen] = useState<Screen>('welcome');
  const [onboardingPage, setOnboardingPage] = useState(0);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(false);
  const [credentialReady, setCredentialReady] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);
  const [requests, setRequests] = useState<LoanRequest[]>([]);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [scenario, setScenario] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<CreditResult | null>(null);
  const [projectTitle, setProjectTitle] = useState('');
  const [description, setDescription] = useState('');
  const [sector, setSector] = useState('');
  const [projectAmount, setProjectAmount] = useState('');
  const [loanAmount, setLoanAmount] = useState('');
  const [annualIncome, setAnnualIncome] = useState('');

  const showNav = screen === 'home' || screen === 'requests';
  useEffect(() => { void refresh(); void getCredentials().then((value) => setCredentialReady(!!value)); }, []);

  async function refresh() {
    // Le mode local garde les données sur l'appareil; le mode backend les recharge depuis FastAPI.
    if (!backendMode) {
      const [savedProjects, savedRequests] = await Promise.all([getProjects(), getRequests()]);
      setProjects(savedProjects); setRequests(savedRequests); return;
    }
    try {
      const savedProjects = await getRemoteProjects();
      setProjects(savedProjects); setRequests(await getRemoteRequests(savedProjects));
    } catch (e) { setError(errorMessage(e)); }
  }

  function navigate(target: Screen) { setError(''); setScreen(target); }

  function validateProfile() {
    if (!name.trim()) { setError('Saisissez votre nom.'); return false; }
    if (backendMode && !/^\S+@\S+\.\S+$/.test(email.trim())) { setError('Saisissez une adresse e-mail valide.'); return false; }
    if (!consent) { setError('Votre consentement est nécessaire pour continuer.'); return false; }
    setError(''); return true;
  }

  async function captureEnrollment(uri: string) {
    setScreen('enrolling'); setBusy(true); setError('');
    try {
      // Redimensionne la photo avant l'envoi et conserve uniquement les identifiants retournés.
      const image = await prepareImage(uri);
      const enrolled = await enroll(image);
      if (backendMode) await createProfile(email.trim(), name.trim());
      await saveCredentials(enrolled.identifier, enrolled.signature);
      setCredentialReady(true); await refresh(); setScreen('home');
    } catch (e) { setError(errorMessage(e)); setScreen('enrollmentError'); }
    finally { setBusy(false); }
  }

  async function continueDemoSignup() {
    if (!mockMode || !validateProfile()) return;
    setScreen('enrolling'); setBusy(true);
    try {
      const enrolled = await enroll('demo-image');
      if (backendMode) await createProfile(email.trim(), name.trim());
      await saveCredentials(enrolled.identifier, enrolled.signature);
      setCredentialReady(true); await refresh(); setScreen('home');
    } catch (e) { setError(errorMessage(e)); setScreen('enrollmentError'); }
    finally { setBusy(false); }
  }

  async function captureVerification(uri: string) {
    setScreen('verifying'); setBusy(true); setError('');
    try {
      const credentials = await getCredentials();
      if (!credentials) throw new Error('Inscription biométrique requise.');
      const image = await prepareImage(uri);
      const response = await verify(image, credentials.identifier, credentials.signature);
      // On ne poursuit vers la demande que si le service confirme la correspondance.
      if (!response.match) throw new Error('Le visage ne correspond pas au selfie d’inscription. Reprenez la photo.');
      setScreen('assessmentDetails');
    } catch (e) { setError(errorMessage(e)); setScreen('verificationError'); }
    finally { setBusy(false); }
  }

  function beginLoan(project: Project) {
    setSelectedProject(project); setLoanAmount(String(project.amount)); setAnnualIncome('');
    setAnswers({}); setResult(null); setError(''); setScreen('verificationIntro');
  }

  async function saveNewProject() {
    const amount = Number(projectAmount.replace(',', '.'));
    if (!projectTitle.trim() || !description.trim() || !sector.trim() || !(amount > 0)) {
      setError('Complétez les champs et saisissez un montant supérieur à zéro.'); return;
    }
    const project: Project = { id: String(Date.now()), title: projectTitle.trim(), description: description.trim(), sector: sector.trim(), amount, createdAt: new Date().toISOString() };
    setBusy(true);
    try {
      // Le formulaire conserve le même format, quel que soit le mode de stockage choisi.
      if (backendMode) await addRemoteProject(project); else await addProject(project);
      setProjectTitle(''); setDescription(''); setSector(''); setProjectAmount('');
      await refresh(); setScreen('home');
    } catch (e) { setError(errorMessage(e)); }
    finally { setBusy(false); }
  }

  function openQuestionnaire() {
    if (!(Number(loanAmount.replace(',', '.')) > 0) || !(Number(annualIncome.replace(',', '.')) > 0)) {
      setError('Saisissez un montant de demande et un revenu annuel valides.'); return;
    }
    setError(''); setScreen('questionnaire');
  }

  async function requestAssessment() {
    if (QUESTIONS.some((question) => !answers[question.id])) { setError('Répondez aux 10 questions pour continuer.'); return; }
    setScreen('assessing'); setBusy(true); setError('');
    try {
      // Le fournisseur renvoie une estimation indicative; elle ne vaut pas décision de crédit.
      const assessed = await assessCredit(Number(loanAmount.replace(',', '.')), Number(annualIncome.replace(',', '.')), answers);
      setResult(assessed); setScreen('result');
    } catch (e) { setError(errorMessage(e)); setScreen('assessmentError'); }
    finally { setBusy(false); }
  }

  async function submitOffer() {
    if (!selectedProject || !result) return;
    const item: LoanRequest = {
      id: String(Date.now()), projectId: selectedProject.id, projectTitle: selectedProject.title,
      amount: Number(loanAmount.replace(',', '.')), risk: result.final_risk_level,
      rate: result.final_interest_rate, status: 'Soumise', createdAt: new Date().toISOString(),
    };
    setBusy(true);
    // Cette action enregistre la demande pour son suivi; elle ne l'approuve pas.
    try { if (backendMode) await addRemoteRequest(item); else await addRequest(item); await refresh(); setScreen('requests'); }
    catch (e) { setError(errorMessage(e)); }
    finally { setBusy(false); }
  }

  function cycleScenario() {
    const next = (scenario + 1) % 5;
    const scenarios = [
      { verification: 'match', risk: 'low' }, { verification: 'no_match', risk: 'medium' },
      { verification: 'face_not_detected', risk: 'high' }, { verification: 'match', risk: 'medium' }, { verification: 'match', risk: 'high' },
    ];
    setScenario(next); setMockScenario(scenarios[next]);
    Alert.alert('Démo', ['Risque faible', 'Visage différent', 'Visage non détecté', 'Risque modéré', 'Risque élevé'][next]);
  }

  let content: React.ReactNode;

  if (screen === 'welcome') {
    const page = introPages[onboardingPage];
    content = <View style={styles.page}>
      <Brand />
      <Text style={styles.eyebrow}>{page.number} · {page.label}</Text>
      <View style={styles.introHero}>
        <View style={styles.heroTop}><Text style={styles.heroMark}>HALISI</Text><Text style={styles.heroNumber}>{page.number}</Text></View>
        <Text style={styles.introTitle}>{page.title}</Text>
        <Text style={styles.introBody}>{page.body}</Text>
        <View style={styles.heroArt}><View style={styles.artCard}><Text style={styles.artNumber}>{page.number}</Text><Text style={styles.artCaption}>VOTRE PROJET, PAS À PAS</Text></View><View style={styles.artDot} /></View>
      </View>
      <View style={styles.pointsCard}>{page.points.map((point, index) => <View key={point} style={styles.pointRow}><Text style={styles.pointCheck}>✓</Text><Text style={styles.pointText}>{point}</Text>{index === 0 && <Text style={styles.pointArrow}>›</Text>}</View>)}</View>
      <View style={styles.pageFooter}><Dots total={3} active={onboardingPage} /><Button title={onboardingPage === 2 ? 'Commencer' : 'Continuer'} onPress={() => onboardingPage < 2 ? setOnboardingPage(onboardingPage + 1) : navigate(credentialReady ? 'home' : 'signup')} />
        <Pressable onPress={() => navigate('webDemo')}><Text style={styles.linkText}>Voir la démonstration web</Text></Pressable>
      </View>
    </View>;
  } else if (screen === 'signup') {
    content = <View style={styles.page}><BackHeader title="Créer mon profil" onBack={() => navigate('welcome')} index="04" />
      <Text style={styles.title}>Votre profil étudiant</Text><Text style={styles.subheading}>Quelques informations pour commencer.</Text>
      <Card><Field label="Nom complet" value={name} onChangeText={setName} placeholder="Ex. Amina Kabeya" autoCapitalize="words" />
        {backendMode && <Field label="Adresse e-mail" value={email} onChangeText={setEmail} placeholder="exemple@domaine.com" autoCapitalize="none" keyboardType="email-address" />}</Card>
      <Card style={styles.consentCard}><Pressable onPress={() => setConsent(!consent)} style={styles.consentRow} accessibilityRole="checkbox" accessibilityState={{ checked: consent }}>
        <View style={[styles.checkbox, consent && styles.checked]}><Text style={styles.checkText}>{consent ? '✓' : ''}</Text></View>
        <Text style={styles.consentText}>J’accepte l’utilisation de mon visage pour vérifier mon identité.</Text>
      </Pressable></Card>
      {error ? <ErrorCard text={error} /> : null}
      <View style={styles.pageFooter}><Button title="Continuer" onPress={() => validateProfile() && navigate('enrollmentIntro')} /><FinePrint /></View>
    </View>;
  } else if (screen === 'enrollmentIntro') {
    content = <View style={styles.page}><BackHeader title={credentialReady ? 'Modifier mon selfie' : 'Prendre un selfie'} onBack={() => navigate(credentialReady ? 'home' : 'signup')} index="05" />
      <Illustration symbol="◉" /><Text style={styles.title}>{credentialReady ? 'Remplacez votre selfie biométrique' : 'Préparez votre selfie'}</Text><Text style={styles.subheading}>{credentialReady ? 'Le nouveau selfie remplacera celui actuellement associé à votre inscription.' : 'Placez votre visage au centre et choisissez un endroit bien éclairé.'}</Text>
      <InfoRows rows={['Regardez l’objectif', 'Retirez lunettes teintées et couvre-chef', 'Votre photo n’est pas enregistrée dans l’application']} />
      {mockMode && <Button title="Continuer sans selfie (démo)" secondary onPress={() => void continueDemoSignup()} busy={busy} />}
      <View style={styles.pageFooter}><Button title="Continuer" onPress={() => navigate('cameraAccess')} /><FinePrint /></View>
    </View>;
  } else if (screen === 'cameraAccess') {
    content = <View style={styles.page}><BackHeader title="Autoriser la caméra" onBack={() => navigate('enrollmentIntro')} index="06" />
      <Illustration symbol="⌕" /><Text style={styles.title}>Autoriser l’accès à la caméra</Text><Text style={styles.subheading}>La caméra sert uniquement à prendre votre selfie d’inscription.</Text>
      <InfoRows rows={['Touchez le bouton ci-dessous', 'Autorisez la caméra dans la fenêtre du téléphone', 'Prenez un selfie de face']} />
      <View style={styles.pageFooter}><CameraCapture buttonTitle="Autoriser la caméra" onCapture={captureEnrollment} disabled={busy} /><FinePrint /></View>
    </View>;
  } else if (screen === 'enrolling' || screen === 'verifying' || screen === 'assessing') {
    const title = screen === 'assessing' ? 'Évaluation en cours' : screen === 'verifying' ? 'Vérification du selfie' : 'Enregistrement du selfie';
    const message = screen === 'assessing' ? 'Nous analysons vos réponses. Cela ne prend qu’un instant.' : 'Gardez votre visage dans le cadre pendant la vérification.';
    content = <LoadingPage title={title} message={message} />;
  } else if (screen === 'enrollmentError') {
    content = <ErrorPage index="08" title="Visage non détecté" message={error || 'Nous n’avons pas réussi à lire votre visage. Reprenez le selfie dans un endroit plus lumineux.'} primary="Reprendre un selfie" onPrimary={() => navigate('cameraAccess')} secondary="Retour au profil" onSecondary={() => navigate('signup')} />;
  } else if (screen === 'home') {
    content = <View style={styles.page}><Brand /><Text style={styles.eyebrow}>MES PROJETS</Text><Text style={styles.title}>Bonjour{name.trim() ? ` ${name.trim().split(' ')[0]}` : ''}</Text>
      <Text style={styles.subheading}>Faisons avancer vos idées étudiantes.</Text>
      {error ? <ErrorCard text={error} /> : null}
      {projects.length === 0 ? <Card style={styles.emptyCard}><Text style={styles.emptyIcon}>＋</Text><Text style={styles.cardTitle}>Un projet à proposer ?</Text><Text style={styles.muted}>Présentez votre idée et préparez une demande de financement.</Text></Card> : projects.map((project) => <Card key={project.id} style={styles.projectCard}>
        <Text style={styles.eyebrowSmall}>{project.sector.toUpperCase()}</Text><Text style={styles.cardTitle}>{project.title}</Text><Text style={styles.muted}>{money(project.amount)} recherchés</Text><Text style={styles.projectDesc} numberOfLines={2}>{project.description}</Text><Button title="Préparer une demande" onPress={() => beginLoan(project)} />
      </Card>)}
      {credentialReady && <Button title="Modifier mon selfie biométrique" secondary onPress={() => navigate('enrollmentIntro')} />}
      <Button title="Déposer un projet" onPress={() => navigate('project')} />
      {mockMode && <Button title="Scénario de démonstration" secondary onPress={cycleScenario} />}
      <FinePrint />
    </View>;
  } else if (screen === 'project') {
    content = <View style={styles.page}><BackHeader title="Déposer un projet" onBack={() => navigate('home')} index="10" />
      <Text style={styles.title}>Parlez-nous de votre idée</Text><Text style={styles.subheading}>Présentez votre projet étudiant et ce qu’il vous aidera à réaliser.</Text>
      <Field label="Nom du projet" value={projectTitle} onChangeText={setProjectTitle} placeholder="Ex. Application de tutorat" />
      <Field label="Description" value={description} onChangeText={setDescription} placeholder="Décrivez votre idée et son utilité…" multiline />
      <Field label="Domaine" value={sector} onChangeText={setSector} placeholder="Ex. Éducation, agriculture…" />
      <Field label="Montant recherché (USD)" value={projectAmount} onChangeText={setProjectAmount} placeholder="Ex. 1 500" keyboardType="decimal-pad" />
      {error ? <ErrorCard text={error} /> : <Text style={styles.helper}>Vous pourrez relire votre demande avant de la soumettre.</Text>}
      <View style={styles.pageFooter}><Button title="Enregistrer mon projet" onPress={() => void saveNewProject()} busy={busy} /><FinePrint /></View>
    </View>;
  } else if (screen === 'verificationIntro') {
    content = <View style={styles.page}><BackHeader title="Vérifier mon identité" onBack={() => navigate('home')} index="13" />
      <Illustration symbol="◉" /><Text style={styles.title}>Vérifions votre identité</Text><Text style={styles.subheading}>Prenez un nouveau selfie pour le comparer à celui de votre inscription.</Text>
      <InfoRows rows={['Regardez l’objectif', 'Retirez lunettes teintées et couvre-chef', 'Vos images ne sont pas conservées']} />
      {mockMode && <Button title="Continuer en démo" secondary onPress={() => navigate('assessmentDetails')} />}
      <View style={styles.pageFooter}><CameraCapture buttonTitle="Prendre un selfie" onCapture={captureVerification} disabled={busy} /><FinePrint /></View>
    </View>;
  } else if (screen === 'verificationError') {
    content = <ErrorPage index="14" title="Visage différent" message={error || 'Le visage ne correspond pas à celui de votre inscription. Reprenez la photo.'} primary="Réessayer" onPrimary={() => navigate('verificationIntro')} secondary="Retour aux projets" onSecondary={() => navigate('home')} />;
  } else if (screen === 'assessmentDetails') {
    content = <View style={styles.page}><BackHeader title="Montant et revenu" onBack={() => navigate('verificationIntro')} index="15" />
      <Text style={styles.title}>Votre demande</Text><Text style={styles.subheading}>Indiquez un montant et votre revenu annuel pour préparer l’évaluation.</Text>
      {selectedProject && <Card style={styles.projectSummary}><Text style={styles.eyebrowSmall}>PROJET SÉLECTIONNÉ</Text><Text style={styles.cardTitle}>{selectedProject.title}</Text></Card>}
      <Field label="Montant demandé (USD)" value={loanAmount} onChangeText={setLoanAmount} keyboardType="decimal-pad" placeholder="Ex. 1 000" />
      <Field label="Revenu annuel (USD)" value={annualIncome} onChangeText={setAnnualIncome} keyboardType="decimal-pad" placeholder="Ex. 3 000" />
      {error ? <ErrorCard text={error} /> : <Text style={styles.helper}>Utilisez le revenu annuel total dont vous disposez.</Text>}
      <View style={styles.pageFooter}><Button title="Continuer au questionnaire" onPress={openQuestionnaire} /><FinePrint /></View>
    </View>;
  } else if (screen === 'questionnaire') {
    content = <View style={styles.page}><BackHeader title="Questionnaire" onBack={() => navigate('assessmentDetails')} index="16" />
      <Text style={styles.title}>Votre situation</Text><Text style={styles.subheading}>Répondez aux questions pour obtenir une évaluation indicative.</Text>
      <Progress current={Object.keys(answers).length} total={QUESTIONS.length} />
      {QUESTIONS.map((question, index) => <QuestionCard key={question.id} question={question} index={index + 1} value={answers[question.id]} onChange={(value) => setAnswers((prev) => ({ ...prev, [question.id]: value }))} />)}
      {error ? <ErrorCard text={error} /> : null}
      <View style={styles.pageFooter}><Button title="Obtenir mon évaluation" onPress={() => void requestAssessment()} busy={busy} disabled={busy} /><Button title="Revoir mes montants" secondary onPress={() => navigate('assessmentDetails')} /><FinePrint /></View>
    </View>;
  } else if (screen === 'assessmentError') {
    content = <ErrorPage index="19" title="Évaluation indisponible" message={error || 'Le service ne répond pas pour le moment. Vos réponses sont conservées.'} primary="Réessayer" onPrimary={() => void requestAssessment()} secondary="Modifier mes réponses" onSecondary={() => navigate('questionnaire')} />;
  } else if (screen === 'result' && result) {
    const accent = result.final_risk_level === 'low' ? styles.resultLow : result.final_risk_level === 'high' ? styles.resultHigh : styles.resultMedium;
    content = <View style={styles.page}><BackHeader title="Votre évaluation" onBack={() => navigate('questionnaire')} index="20" />
      <Text style={styles.title}>Votre évaluation</Text><Text style={styles.subheading}>Voici une estimation indicative basée sur vos réponses.</Text>
      <View style={[styles.resultCard, accent]}><Text style={styles.resultLabel}>PROFIL DE RISQUE</Text><RiskBadge level={result.final_risk_level} /><Text style={styles.resultRate}>{result.final_interest_rate}</Text><Text style={styles.resultCaption}>Taux indicatif proposé</Text></View>
      <Card><Text style={styles.cardTitle}>Pourquoi ce résultat ?</Text><Text style={styles.body}>{result.decision_reason}</Text></Card>
      <Card style={styles.advisory}><Text style={styles.cardTitle}>Conseil</Text><Text style={styles.body}>{result.advisory}</Text></Card>
      <FinePrint />
      <View style={styles.pageFooter}><Button title="Soumettre ma demande" onPress={() => void submitOffer()} busy={busy} /><Button title="Modifier mes réponses" secondary onPress={() => navigate('questionnaire')} /><FinePrint /></View>
    </View>;
  } else if (screen === 'requests') {
    content = <View style={styles.page}><Brand /><Text style={styles.eyebrow}>VOTRE SUIVI</Text><Text style={styles.title}>Mes demandes</Text>
      {requests.length === 0 ? <Card style={styles.emptyCard}><Text style={styles.emptyIcon}>▤</Text><Text style={styles.cardTitle}>Aucune demande pour le moment</Text><Text style={styles.muted}>Après avoir préparé un projet, vos demandes apparaîtront ici.</Text></Card> : requests.map((request) => <Card key={request.id} style={styles.projectCard}>
        <Text style={styles.eyebrowSmall}>DEMANDE SOUMISE</Text><Text style={styles.cardTitle}>{request.projectTitle}</Text><Text style={styles.muted}>{money(request.amount)} · {new Date(request.createdAt).toLocaleDateString('fr-FR')}</Text><RiskBadge level={request.risk} /><Text style={styles.body}>Taux indicatif · {request.rate}</Text>
      </Card>)}
      <FinePrint />
    </View>;
  } else if (screen === 'webDemo') {
    content = <View style={styles.page}><Brand /><Text style={styles.eyebrow}>25 · DÉMONSTRATION WEB</Text>
      <View style={styles.demoHero}><Text style={styles.demoHeading}>Préparez votre demande de financement.</Text><Text style={styles.demoBody}>Présentez votre projet étudiant et suivez chaque étape dans un même espace.</Text><View style={styles.demoChecklist}><Text style={styles.demoCheck}>✓ Déposer un projet</Text><Text style={styles.demoCheck}>✓ Obtenir une évaluation indicative</Text><Text style={styles.demoCheck}>✓ Suivre sa demande</Text></View></View>
      <Card><Text style={styles.cardTitle}>Un parcours simple</Text><Text style={styles.muted}>Créez votre profil, décrivez votre projet et répondez au questionnaire.</Text></Card>
      <View style={styles.pageFooter}><Button title="Créer mon profil étudiant" onPress={() => navigate('signup')} /><Button title="Retour à l’accueil" secondary onPress={() => navigate('welcome')} /></View>
    </View>;
  } else {
    content = <View style={styles.page}><Brand /><Text style={styles.title}>Préparation en cours</Text><Text style={styles.muted}>Patientez un instant.</Text></View>;
  }

  return <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <StatusBar style="dark" />
    <ScrollView key={screen} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scrollContent}>{content}</ScrollView>
    {showNav && <View style={styles.bottomNav}>
      <NavButton title="Projets" icon="⌂" active={screen === 'home'} onPress={() => navigate('home')} />
      <NavButton title="Demandes" icon="▤" active={screen === 'requests'} onPress={() => navigate('requests')} />
    </View>}
  </KeyboardAvoidingView>;
}

function Brand() { return <View style={styles.brandRow}><View style={styles.brandMark}><Text style={styles.brandMarkText}>H</Text></View><Text style={styles.brandName}>HALISI</Text><Text style={styles.brandCaption}>FINANCE</Text></View>; }
function Dots({ total, active }: { total: number; active: number }) { return <View style={styles.dots}>{Array.from({ length: total }).map((_, index) => <View key={index} style={[styles.dot, active === index && styles.dotActive]} />)}</View>; }
function FinePrint() { return <Text style={styles.fineprint}>{WARNING}</Text>; }
function BackHeader({ title, onBack, index }: { title: string; onBack: () => void; index: string }) {
  return <View style={styles.header}><Pressable onPress={onBack} hitSlop={10} accessibilityRole="button"><Text style={styles.back}>‹ Retour</Text></Pressable><Text style={styles.headerTitle}>{title}</Text><Text style={styles.headerIndex}>{index}</Text></View>;
}
function Field({ label, value, onChangeText, placeholder, keyboardType, multiline, autoCapitalize }: { label: string; value: string; onChangeText: (value: string) => void; placeholder: string; keyboardType?: 'default' | 'decimal-pad' | 'email-address'; multiline?: boolean; autoCapitalize?: 'none' | 'words' | 'sentences' }) {
  return <View style={styles.field}><Text style={styles.label}>{label}</Text><TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor="#98a79d" keyboardType={keyboardType || 'default'} autoCapitalize={autoCapitalize} multiline={multiline} textAlignVertical={multiline ? 'top' : 'center'} style={[styles.input, multiline && styles.multiline]} /></View>;
}
function ErrorCard({ text }: { text: string }) { return <View style={styles.errorCard}><Text style={styles.errorIcon}>!</Text><Text accessibilityRole="alert" style={styles.errorText}>{text}</Text></View>; }
function Illustration({ symbol }: { symbol: string }) { return <View style={styles.illustration}><View style={styles.illustrationCircle}><Text style={styles.illustrationIcon}>{symbol}</Text></View><View style={styles.illustrationAccent} /></View>; }
function InfoRows({ rows }: { rows: string[] }) { return <Card style={styles.infoRows}>{rows.map((row) => <View key={row} style={styles.infoRow}><Text style={styles.pointCheck}>✓</Text><Text style={styles.pointText}>{row}</Text></View>)}</Card>; }
function LoadingPage({ title, message }: { title: string; message: string }) { return <View style={[styles.page, styles.loadingPage]}><Brand /><Illustration symbol="◌" /><Text style={styles.title}>{title}</Text><Text style={styles.subheading}>{message}</Text><View style={styles.loadingTrack}><View style={styles.loadingFill} /></View></View>; }
function ErrorPage({ index, title, message, primary, onPrimary, secondary, onSecondary }: { index: string; title: string; message: string; primary: string; onPrimary: () => void; secondary: string; onSecondary: () => void }) {
  return <View style={styles.page}><Brand /><Text style={styles.eyebrow}>{index} · ERREUR</Text><View style={styles.errorHero}><Text style={styles.errorHeroIcon}>!</Text></View><Text style={styles.title}>{title}</Text><Text style={styles.subheading}>{message}</Text><View style={styles.pageFooter}><Button title={primary} onPress={onPrimary} /><Button title={secondary} secondary onPress={onSecondary} /></View></View>;
}
function Progress({ current, total }: { current: number; total: number }) { return <View style={styles.progressWrap}><View style={styles.progressMeta}><Text style={styles.eyebrowSmall}>VOTRE PROGRESSION</Text><Text style={styles.progressCount}>{current}/{total}</Text></View><View style={styles.progressTrack}><View style={[styles.progressFill, { width: `${(current / total) * 100}%` }]} /></View></View>; }
function NavButton({ title, icon, active, onPress }: { title: string; icon: string; active: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="tab" accessibilityState={{ selected: active }} onPress={onPress} style={styles.navItem}><Text style={[styles.navIcon, active && styles.navActive]}>{icon}</Text><Text style={[styles.navLabel, active && styles.navActive]}>{title}</Text></Pressable>;
}
function errorMessage(error: unknown) { if (error && typeof error === 'object' && 'message' in error) return String(error.message); return 'Une erreur est survenue. Réessayez.'; }

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#f4f6f2' },
  scrollContent: { flexGrow: 1 },
  page: { width: '100%', maxWidth: 460, alignSelf: 'center', flexGrow: 1, paddingHorizontal: 22, paddingTop: 25, paddingBottom: 22 },
  brandRow: { height: 40, flexDirection: 'row', alignItems: 'center', marginBottom: 24 },
  brandMark: { width: 29, height: 29, borderRadius: 9, backgroundColor: '#126342', alignItems: 'center', justifyContent: 'center', marginRight: 8 },
  brandMarkText: { color: '#fff', fontSize: 19, fontWeight: '900' },
  brandName: { color: '#174a35', fontSize: 16, fontWeight: '900', letterSpacing: 1.2 },
  brandCaption: { color: '#718078', fontSize: 8, fontWeight: '800', letterSpacing: 1.2, marginLeft: 7, marginTop: 7 },
  eyebrow: { color: '#16804f', letterSpacing: 1.2, fontSize: 10, fontWeight: '900', marginTop: 4, marginBottom: 8 },
  eyebrowSmall: { color: '#16804f', letterSpacing: 1, fontSize: 9, fontWeight: '900', marginBottom: 7 },
  title: { color: '#17372a', fontSize: 28, lineHeight: 34, fontWeight: '900', letterSpacing: -0.6, marginTop: 6, marginBottom: 8 },
  subheading: { color: '#68786f', fontSize: 14, lineHeight: 21, marginBottom: 17 },
  introHero: { minHeight: 270, backgroundColor: '#103d2c', borderRadius: 20, padding: 20, marginTop: 8, marginBottom: 14, overflow: 'hidden' },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  heroMark: { color: '#b8d7a0', fontSize: 10, letterSpacing: 1.7, fontWeight: '900' },
  heroNumber: { color: '#143f2f', backgroundColor: '#d5ea6f', overflow: 'hidden', borderRadius: 7, paddingHorizontal: 9, paddingVertical: 5, fontWeight: '900', fontSize: 12 },
  introTitle: { color: '#fff', fontSize: 27, lineHeight: 33, fontWeight: '900', maxWidth: 290, marginTop: 26 },
  introBody: { color: '#d8e7de', fontSize: 14, lineHeight: 21, maxWidth: 300, marginTop: 10 },
  heroArt: { position: 'absolute', bottom: 17, right: 18, width: 106, height: 52, backgroundColor: '#1c6548', borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  artCard: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  artNumber: { color: '#d5ea6f', fontSize: 20, fontWeight: '900' },
  artCaption: { color: '#cce1d3', fontSize: 6, fontWeight: '800', width: 40 },
  artDot: { position: 'absolute', width: 8, height: 8, borderRadius: 4, top: -3, right: 13, backgroundColor: '#f2be55' },
  pointsCard: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#e5ebe4', borderRadius: 15, paddingHorizontal: 14, marginBottom: 14 },
  pointRow: { minHeight: 43, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#edf1ed' },
  pointCheck: { color: '#188051', backgroundColor: '#e8f4eb', borderRadius: 20, width: 21, height: 21, lineHeight: 21, textAlign: 'center', fontSize: 12, fontWeight: '900', marginRight: 10, overflow: 'hidden' },
  pointText: { color: '#344a3d', fontSize: 12, fontWeight: '700', flex: 1 },
  pointArrow: { color: '#16804f', fontSize: 22, paddingHorizontal: 4 },
  pageFooter: { marginTop: 'auto', paddingTop: 16 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginBottom: 10 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#cbd7ce' },
  dotActive: { width: 21, backgroundColor: '#16734b' },
  linkText: { color: '#577263', fontSize: 12, textAlign: 'center', paddingVertical: 6, fontWeight: '700' },
  header: { minHeight: 42, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 22 },
  back: { color: '#16734b', fontWeight: '800', fontSize: 13, minWidth: 67 },
  headerTitle: { color: '#213b2f', fontSize: 15, fontWeight: '800', flex: 1, textAlign: 'center' },
  headerIndex: { color: '#8a9a90', fontSize: 11, fontWeight: '800', minWidth: 30, textAlign: 'right' },
  field: { marginVertical: 7 },
  label: { color: '#294438', fontSize: 12, fontWeight: '800', marginBottom: 7 },
  input: { borderWidth: 1, borderColor: '#dce6df', backgroundColor: '#fff', borderRadius: 10, paddingHorizontal: 13, minHeight: 48, fontSize: 14, color: '#20372d' },
  multiline: { height: 100, paddingTop: 12 },
  consentCard: { padding: 13 },
  consentRow: { flexDirection: 'row', alignItems: 'center' },
  checkbox: { width: 21, height: 21, borderWidth: 1.4, borderColor: '#9aaba0', borderRadius: 6, marginRight: 10, alignItems: 'center', justifyContent: 'center' },
  checked: { backgroundColor: '#16734b', borderColor: '#16734b' },
  checkText: { color: '#fff', fontWeight: '900', fontSize: 13 },
  consentText: { flex: 1, fontSize: 12, lineHeight: 18, color: '#43584c' },
  illustration: { height: 155, backgroundColor: '#e8f2e9', borderRadius: 18, alignItems: 'center', justifyContent: 'center', marginBottom: 22, overflow: 'hidden' },
  illustrationCircle: { height: 90, width: 90, borderRadius: 45, backgroundColor: '#16734b', alignItems: 'center', justifyContent: 'center' },
  illustrationIcon: { color: '#fff', fontSize: 44, fontWeight: '400' },
  illustrationAccent: { position: 'absolute', height: 17, width: 17, borderRadius: 9, backgroundColor: '#d5ea6f', top: 24, right: 44 },
  infoRows: { padding: 12 },
  infoRow: { flexDirection: 'row', alignItems: 'center', marginVertical: 5 },
  emptyCard: { alignItems: 'flex-start', backgroundColor: '#eaf3e9', borderColor: '#dceadb', padding: 18, marginTop: 8 },
  emptyIcon: { color: '#16804f', fontSize: 25, marginBottom: 6 },
  cardTitle: { fontSize: 15, lineHeight: 21, fontWeight: '800', color: '#203a2e', marginBottom: 5 },
  muted: { color: '#728078', fontSize: 12, lineHeight: 18 },
  projectCard: { padding: 15, marginVertical: 7 },
  projectDesc: { color: '#52655b', fontSize: 12, lineHeight: 18, marginTop: 8, marginBottom: 8 },
  projectSummary: { backgroundColor: '#edf5ee' },
  helper: { color: '#76837b', fontSize: 11, lineHeight: 16, marginVertical: 8 },
  fineprint: { color: '#849088', fontSize: 9, lineHeight: 14, textAlign: 'center', marginTop: 10 },
  errorCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff0ec', borderWidth: 1, borderColor: '#f4d4ca', borderRadius: 12, padding: 12, marginVertical: 8 },
  errorIcon: { color: '#b14533', backgroundColor: '#f9d9d0', borderRadius: 12, width: 22, height: 22, textAlign: 'center', lineHeight: 22, fontWeight: '900', marginRight: 9, overflow: 'hidden' },
  errorText: { color: '#8d392d', fontSize: 12, lineHeight: 18, flex: 1 },
  errorHero: { height: 125, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff0ec', borderRadius: 17, marginBottom: 20 },
  errorHeroIcon: { color: '#b14533', fontSize: 45, fontWeight: '800' },
  loadingPage: { justifyContent: 'center' },
  loadingTrack: { height: 5, backgroundColor: '#dce9df', borderRadius: 4, overflow: 'hidden', marginTop: 24 },
  loadingFill: { height: 5, width: '56%', backgroundColor: '#16804f', borderRadius: 4 },
  progressWrap: { marginVertical: 6 },
  progressMeta: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  progressCount: { color: '#547365', fontSize: 11, fontWeight: '800' },
  progressTrack: { height: 5, borderRadius: 4, backgroundColor: '#e1e9e3', marginTop: 6, marginBottom: 8, overflow: 'hidden' },
  progressFill: { height: 5, backgroundColor: '#16734b', borderRadius: 4 },
  resultCard: { borderRadius: 17, padding: 18, marginVertical: 10 },
  resultLow: { backgroundColor: '#103d2c' },
  resultMedium: { backgroundColor: '#38523c' },
  resultHigh: { backgroundColor: '#553b2b' },
  resultLabel: { color: '#d7e9dd', fontSize: 9, fontWeight: '900', letterSpacing: 1.2 },
  resultRate: { color: '#fff', fontSize: 37, fontWeight: '900', marginTop: 2 },
  resultCaption: { color: '#d7e9dd', fontSize: 11, marginTop: 1 },
  body: { color: '#43584c', fontSize: 13, lineHeight: 20 },
  advisory: { backgroundColor: '#fff4d9', borderColor: '#f0e2bc' },
  bottomNav: { maxWidth: 460, width: '100%', alignSelf: 'center', flexDirection: 'row', backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#e5ebe6', paddingTop: 7, paddingBottom: Platform.OS === 'ios' ? 19 : 8 },
  navItem: { flex: 1, alignItems: 'center', padding: 3 },
  navIcon: { fontSize: 19, color: '#849289' },
  navLabel: { fontSize: 10, fontWeight: '700', color: '#849289', marginTop: 1 },
  navActive: { color: '#16734b' },
  demoHero: { backgroundColor: '#103d2c', borderRadius: 17, padding: 18, marginBottom: 13 },
  demoHeading: { color: '#fff', fontSize: 24, lineHeight: 29, fontWeight: '900', maxWidth: 270 },
  demoBody: { color: '#d8e7de', fontSize: 12, lineHeight: 18, marginTop: 8, maxWidth: 275 },
  demoChecklist: { backgroundColor: '#1b6145', borderRadius: 10, padding: 10, marginTop: 14, gap: 7 },
  demoCheck: { color: '#f4f8f3', fontSize: 10, fontWeight: '700' },
});
