import React, { useEffect, useState } from 'react';
import {
  BrowserRouter, Link, Navigate, Route, Routes, useNavigate, useParams, useSearchParams
} from 'react-router-dom';
import api from './services/api';
import { AuthProvider, useAuth } from './context/AuthContext';
import './App.css';

const ROLES = ['JOB_SEEKER', 'RECRUITER', 'ADMIN'];
const APPLICATION_STATUSES = ['SUBMITTED', 'REVIEWING', 'SHORTLISTED', 'REJECTED', 'HIRED'];

function payload(response) {
  return response.data && response.data.data ? response.data.data : response.data;
}

function messageFrom(error) {
  return error.response && error.response.data
    ? error.response.data.message || error.response.data.error || 'Something went wrong. Please try again.'
    : 'Unable to reach the service. Check your connection and try again.';
}

function useRequest() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const run = async (operation) => {
    setBusy(true);
    setError('');
    try {
      return await operation();
    } catch (requestError) {
      setError(messageFrom(requestError));
      return null;
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, setError, run };
}

function Loading({ label = 'Loading' }) {
  return <div className="state-card" role="status"><span className="spinner" />{label}…</div>;
}

function ErrorMessage({ children }) {
  return children ? <div className="alert alert-error" role="alert">{children}</div> : null;
}

function EmptyState({ title, children }) {
  return <div className="empty-state"><span className="empty-icon" aria-hidden="true">✦</span><h2>{title}</h2><p>{children}</p></div>;
}

function AuthGate({ roles, children }) {
  const { user, loading } = useAuth();
  if (loading) return <Loading label="Checking your session" />;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/dashboard" replace />;
  return children;
}

function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const signOut = () => {
    logout();
    navigate('/');
  };
  const dashboardPath = user && user.role === 'RECRUITER'
    ? '/recruiter/jobs'
    : user && user.role === 'ADMIN' ? '/admin' : '/applications';

  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="nav-wrap">
          <Link className="brand" to="/" aria-label="Careerly home">
            <span className="brand-mark">C</span><span>careerly<span className="brand-dot">.</span></span>
          </Link>
          <nav className="main-nav" aria-label="Main navigation">
            <Link to="/">Find a job</Link>
            {user && <Link to={dashboardPath}>{user.role === 'JOB_SEEKER' ? 'My applications' : user.role === 'ADMIN' ? 'Admin' : 'Recruiter space'}</Link>}
          </nav>
          <div className="nav-actions">
            {user ? (
              <>
                <span className="user-greeting">Hi, {user.name || user.email}</span>
                <button className="button button-outline button-small" onClick={signOut}>Log out</button>
              </>
            ) : (
              <>
                <Link className="nav-login" to="/login">Log in</Link>
                <Link className="button button-primary button-small" to="/register">Get started</Link>
              </>
            )}
          </div>
        </div>
      </header>
      <main className="main-content"><Routes>
        <Route path="/" element={<JobSearchPage />} />
        <Route path="/jobs/:jobId" element={<JobDetailPage />} />
        <Route path="/login" element={user ? <Navigate to="/dashboard" replace /> : <AuthPage mode="login" />} />
        <Route path="/register" element={user ? <Navigate to="/dashboard" replace /> : <AuthPage mode="register" />} />
        <Route path="/dashboard" element={<DashboardRedirect />} />
        <Route path="/applications" element={<AuthGate roles={['JOB_SEEKER']}><SeekerApplicationsPage /></AuthGate>} />
        <Route path="/recruiter/jobs" element={<AuthGate roles={['RECRUITER']}><RecruiterJobsPage /></AuthGate>} />
        <Route path="/recruiter/jobs/:jobId/applicants" element={<AuthGate roles={['RECRUITER']}><ApplicantsPage /></AuthGate>} />
        <Route path="/admin" element={<AuthGate roles={['ADMIN']}><AdminPage /></AuthGate>} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes></main>
      <footer className="site-footer"><span>careerly<span className="brand-dot">.</span></span><span>Find work that moves you.</span></footer>
    </div>
  );
}

function DashboardRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <Loading />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'RECRUITER') return <Navigate to="/recruiter/jobs" replace />;
  if (user.role === 'ADMIN') return <Navigate to="/admin" replace />;
  return <Navigate to="/applications" replace />;
}

function JobSearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [form, setForm] = useState({
    q: searchParams.get('q') || '',
    location: searchParams.get('location') || '',
    employmentType: searchParams.get('employmentType') || ''
  });
  const [jobs, setJobs] = useState([]);
  const [pagination, setPagination] = useState({});
  const { busy, error, run } = useRequest();
  const page = Number(searchParams.get('page') || 1);
  const queryString = searchParams.toString();

  useEffect(() => {
    run(async () => {
      const response = await api.get(`/jobs${queryString ? `?${queryString}` : ''}`);
      const data = payload(response);
      setJobs(data.jobs || []);
      setPagination(data.pagination || {});
    });
  // run is intentionally excluded: the URL is the search state.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryString]);

  const submitSearch = (event) => {
    event.preventDefault();
    const next = new URLSearchParams();
    Object.entries(form).forEach(([key, value]) => { if (value) next.set(key, value); });
    next.set('page', '1');
    next.set('limit', '10');
    setSearchParams(next);
  };
  const totalPages = Number(pagination.totalPages || pagination.pages || 1);
  const changePage = (nextPage) => {
    const next = new URLSearchParams(searchParams);
    next.set('page', String(nextPage));
    setSearchParams(next);
  };

  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-line" />YOUR NEXT CHAPTER STARTS HERE</div>
          <h1>Find work that<br /><span>feels like you.</span></h1>
          <p>Thoughtful opportunities, from teams building what’s next. Your next great role is closer than you think.</p>
          <div className="hero-proof"><div className="avatar-stack"><i>J</i><i>M</i><i>A</i></div><span>People finding better work, every day</span></div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="art-orbit orbit-one" /><div className="art-orbit orbit-two" />
          <div className="art-card art-card-main"><span className="art-icon">✳</span><div className="art-card-lines"><b /><i /><i /></div><span className="art-check">✓</span></div>
          <div className="art-card art-card-float"><span className="float-spark">✦</span><div><b>New possibilities</b><small>One good match away</small></div></div>
          <span className="art-star star-one">✦</span><span className="art-star star-two">✳</span>
        </div>
      </section>
      <section className="search-section" aria-labelledby="job-search-title">
        <div className="section-heading">
          <div><div className="eyebrow"><span className="eyebrow-line" />CURATED FOR YOUR NEXT MOVE</div><h2 id="job-search-title">Find your <span>fit.</span></h2></div>
          <span className="results-note">{pagination.total ?? jobs.length} opportunities to explore</span>
        </div>
        <form className="search-panel" onSubmit={submitSearch}>
          <label className="search-field"><span className="field-icon" aria-hidden="true">⌕</span><span className="sr-only">Job title or keyword</span><input value={form.q} onChange={(e) => setForm({ ...form, q: e.target.value })} placeholder="Job title or keyword" /></label>
          <label className="search-field"><span className="field-icon" aria-hidden="true">⌖</span><span className="sr-only">Location</span><input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="City, state, or remote" /></label>
          <label className="search-field search-select"><span className="sr-only">Employment type</span><select value={form.employmentType} onChange={(e) => setForm({ ...form, employmentType: e.target.value })}><option value="">All job types</option><option>FULL_TIME</option><option>PART_TIME</option><option>CONTRACT</option><option>INTERNSHIP</option><option>TEMPORARY</option></select></label>
          <button className="button button-primary search-button" type="submit">Search jobs <span aria-hidden="true">→</span></button>
        </form>
        <div className="jobs-heading"><h3>Latest opportunities</h3><span>New possibilities, posted recently</span></div>
        <ErrorMessage>{error}</ErrorMessage>
        {busy ? <Loading label="Finding opportunities" /> : jobs.length ? (
          <div className="job-grid">{jobs.map((job) => <JobCard key={job._id || job.id} job={job} />)}</div>
        ) : <EmptyState title="No jobs found just yet">Try a different keyword or location and see what opens up.</EmptyState>}
        {!busy && jobs.length > 0 && totalPages > 1 && <div className="pagination">
          <button className="button button-outline" disabled={page <= 1} onClick={() => changePage(page - 1)}>← Previous</button>
          <span>Page {page} of {totalPages}</span>
          <button className="button button-outline" disabled={page >= totalPages} onClick={() => changePage(page + 1)}>Next →</button>
        </div>}
      </section>
    </>
  );
}

function JobCard({ job }) {
  return (
    <article className="job-card">
      <div className="job-card-top"><div className="company-mark">{(job.company || job.companyName || 'C').charAt(0).toUpperCase()}</div><span className="job-type">{formatLabel(job.employmentType || 'Opportunity')}</span></div>
      <h3><Link to={`/jobs/${job._id || job.id}`}>{job.title || 'Untitled position'}</Link></h3>
      <p className="company-name">{job.company || job.companyName || 'Company'}</p>
      <div className="job-meta"><span>⌖ {job.location || 'Location not specified'}</span>{job.salary && <span>↗ {job.salary}</span>}</div>
      {job.description && <p className="job-snippet">{job.description}</p>}
      <div className="job-card-bottom"><span className="posted-date">{job.createdAt ? formatDate(job.createdAt) : 'Open position'}</span><Link className="text-link" to={`/jobs/${job._id || job.id}`}>View role <span aria-hidden="true">↗</span></Link></div>
    </article>
  );
}

function JobDetailPage() {
  const { jobId } = useParams();
  const { user } = useAuth();
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const { busy, error, setError, run } = useRequest();
  const [coverLetter, setCoverLetter] = useState('');
  const [resume, setResume] = useState(null);
  const [applied, setApplied] = useState(false);

  useEffect(() => {
    api.get(`/jobs/${jobId}`)
      .then((response) => setJob(payload(response).job))
      .catch((requestError) => setError(messageFrom(requestError)))
      .finally(() => setLoading(false));
  }, [jobId, setError]);

  const apply = (event) => {
    event.preventDefault();
    run(async () => {
      const formData = new FormData();
      if (resume) formData.append('resume', resume);
      if (coverLetter.trim()) formData.append('coverLetter', coverLetter.trim());
      await api.post(`/jobs/${jobId}/applications`, formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      setApplied(true);
    });
  };

  if (loading) return <Loading label="Loading role" />;
  if (!job) return <div className="page-wrap"><ErrorMessage>{error || 'This job could not be found.'}</ErrorMessage><Link className="text-link" to="/">← Back to jobs</Link></div>;
  const isSeeker = user && user.role === 'JOB_SEEKER';

  return <section className="page-wrap detail-page">
    <Link className="back-link" to="/">← All opportunities</Link>
    <div className="detail-layout">
      <article className="detail-main">
        <div className="detail-company"><div className="company-mark company-mark-large">{(job.company || job.companyName || 'C').charAt(0).toUpperCase()}</div><div><h1>{job.title}</h1><p>{job.company || job.companyName || 'Company'} <span>·</span> {job.location || 'Location not specified'}</p></div></div>
        <div className="detail-tags"><span className="job-type">{formatLabel(job.employmentType || 'Opportunity')}</span>{job.salary && <span className="job-type">{job.salary}</span>}</div>
        <div className="detail-copy"><h2>About this role</h2><p className="preserve-lines">{job.description || 'The employer has not added a description yet.'}</p>
          {job.requirements && <><h2>What you’ll bring</h2><p className="preserve-lines">{job.requirements}</p></>}
        </div>
      </article>
      <aside className="apply-card">
        <h2>Ready to take the next step?</h2><p>Share your application with the hiring team.</p>
        {!user && <><Link className="button button-primary button-block" to="/login">Log in to apply</Link><p className="muted center">New to Careerly? <Link to="/register">Create an account</Link></p></>}
        {user && !isSeeker && <p className="alert alert-info">Applications are available to job seekers.</p>}
        {isSeeker && (applied ? <div className="success-panel"><span>✓</span><b>Application sent</b><p>Your application has been shared with the hiring team.</p></div> : <form onSubmit={apply} className="form-stack">
          <label>Cover letter <span className="muted">(optional)</span><textarea rows="5" maxLength="3000" value={coverLetter} onChange={(e) => setCoverLetter(e.target.value)} placeholder="Tell them what makes you a great fit…" /></label>
          <label>Resume <span className="muted">(optional)</span><input type="file" accept=".pdf,.doc,.docx" onChange={(e) => setResume(e.target.files[0] || null)} /></label>
          <ErrorMessage>{error}</ErrorMessage><button className="button button-primary button-block" disabled={busy}>{busy ? 'Sending…' : 'Submit application'}</button>
        </form>)}
      </aside>
    </div>
  </section>;
}

function AuthPage({ mode }) {
  const register = mode === 'register';
  const { authenticate } = useAuth();
  const navigate = useNavigate();
  const { busy, error, run } = useRequest();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'JOB_SEEKER' });
  const submit = (event) => {
    event.preventDefault();
    run(async () => {
      await authenticate(register ? '/auth/register' : '/auth/login', register ? form : { email: form.email, password: form.password });
      navigate('/dashboard');
    });
  };
  return <section className="auth-page">
    <div className="auth-aside"><div className="auth-aside-inner"><span className="auth-emblem">✳</span><div className="eyebrow">A BETTER WAY FORWARD</div><h1>{register ? 'Make room for what’s next.' : 'Good to have you back.'}</h1><p>{register ? 'Create your free account and find a role that fits the way you want to work.' : 'Sign in to pick up where you left off and keep your next move in motion.'}</p><div className="auth-quote">“The right opportunity can change everything.”</div></div></div>
    <div className="auth-form-wrap"><div className="auth-form-box">
      <Link to="/" className="back-link">← Back to jobs</Link><h2>{register ? 'Create your account' : 'Welcome back'}</h2><p className="muted">{register ? 'A few details and you’re on your way.' : 'Enter your details to sign in.'}</p>
      <ErrorMessage>{error}</ErrorMessage>
      <form className="form-stack" onSubmit={submit}>
        {register && <label>Full name<input required autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Your name" /></label>}
        <label>Email address<input required type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" /></label>
        <label>Password<input required type="password" autoComplete={register ? 'new-password' : 'current-password'} minLength="8" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="At least 8 characters" /></label>
        {register && <label>I’m here to…<select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}><option value="JOB_SEEKER">Find a job</option><option value="RECRUITER">Hire great people</option></select></label>}
        <button className="button button-primary button-block auth-submit" disabled={busy}>{busy ? 'Please wait…' : register ? 'Create account' : 'Log in'}</button>
      </form>
      <p className="auth-switch">{register ? 'Already have an account?' : 'New to Careerly?'} <Link to={register ? '/login' : '/register'}>{register ? 'Log in' : 'Create an account'}</Link></p>
    </div></div>
  </section>;
}

function SeekerApplicationsPage() {
  const { busy, error, run } = useRequest();
  const [applications, setApplications] = useState([]);
  useEffect(() => {
    run(async () => {
      const response = await api.get('/applications/mine');
      const data = payload(response);
      setApplications(data.applications || []);
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <section className="page-wrap dashboard-page">
    <PageIntro eyebrow="YOUR NEXT CHAPTER" title="My applications" description="Keep an eye on the opportunities you’ve put your name forward for." />
    <ErrorMessage>{error}</ErrorMessage>
    {busy ? <Loading label="Loading your applications" /> : applications.length ? <div className="application-list">{applications.map((application) => {
      const job = application.job || application.jobId || {};
      return <article className="application-card" key={application._id || application.id}>
        <div className="application-company">{(job.company || job.companyName || 'C').charAt(0).toUpperCase()}</div>
        <div className="application-info"><h3>{job.title || application.jobTitle || 'Job application'}</h3><p>{job.company || job.companyName || 'Company'} · {job.location || 'Location not specified'}</p><small>Applied {application.createdAt ? formatDate(application.createdAt) : 'recently'}</small></div>
        <StatusBadge status={application.status || 'SUBMITTED'} />
        {(job._id || application.jobId) && <Link className="text-link" to={`/jobs/${job._id || application.jobId}`}>View job ↗</Link>}
      </article>;
    })}</div> : <EmptyState title="Your next move starts here">You haven’t applied to a role yet. <Link to="/">Explore the latest opportunities</Link>.</EmptyState>}
  </section>;
}

const EMPTY_JOB = { title: '', company: '', location: '', employmentType: 'FULL_TIME', salary: '', description: '', requirements: '' };

function RecruiterJobsPage() {
  const { busy, error, run } = useRequest();
  const [jobs, setJobs] = useState([]);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_JOB);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const loadJobs = async () => {
    const response = await api.get('/jobs/mine');
    const data = payload(response);
    setJobs(data.jobs || []);
  };
  useEffect(() => {
    run(loadJobs);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startEdit = (job) => {
    setEditing(job._id || job.id);
    setForm({
      title: job.title || '',
      company: job.company || job.companyName || '',
      location: job.location || '',
      employmentType: job.employmentType || 'FULL_TIME',
      salary: job.salary || '',
      description: job.description || '',
      requirements: job.requirements || ''
    });
    setFormError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const resetForm = () => { setEditing(null); setForm(EMPTY_JOB); setFormError(''); };
  const saveJob = async (event) => {
    event.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      const path = editing ? `/jobs/${editing}` : '/jobs';
      await api[editing ? 'patch' : 'post'](path, form);
      resetForm();
      await loadJobs();
    } catch (requestError) {
      setFormError(messageFrom(requestError));
    } finally {
      setSaving(false);
    }
  };
  const deleteJob = (jobId) => run(async () => {
    await api.delete(`/jobs/${jobId}`);
    await loadJobs();
  });

  return <section className="page-wrap dashboard-page">
    <PageIntro eyebrow="RECRUITER SPACE" title="Your open roles" description="Create and manage opportunities, then follow applications as they come in." />
    <div className="recruiter-layout">
      <form className="manage-form" onSubmit={saveJob}>
        <div className="form-heading"><div><span className="eyebrow">{editing ? 'UPDATE OPPORTUNITY' : 'NEW OPPORTUNITY'}</span><h2>{editing ? 'Edit this role' : 'Post a role'}</h2></div>{editing && <button type="button" className="text-button" onClick={resetForm}>Cancel edit</button>}</div>
        <div className="form-stack">
          <label>Job title<input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Product Designer" /></label>
          <label>Company<input required value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} placeholder="Company name" /></label>
          <label>Location<input required value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="City or Remote" /></label>
          <label>Employment type<select value={form.employmentType} onChange={(e) => setForm({ ...form, employmentType: e.target.value })}><option>FULL_TIME</option><option>PART_TIME</option><option>CONTRACT</option><option>INTERNSHIP</option><option>TEMPORARY</option></select></label>
          <label>Salary range <span className="muted">(optional)</span><input value={form.salary || ''} onChange={(e) => setForm({ ...form, salary: e.target.value })} placeholder="e.g. $80k–$100k" /></label>
          <label>Description<textarea required rows="5" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Tell candidates about the role…" /></label>
          <label>Requirements <span className="muted">(optional)</span><textarea rows="4" value={form.requirements || ''} onChange={(e) => setForm({ ...form, requirements: e.target.value })} placeholder="Skills, experience, and qualifications…" /></label>
          <ErrorMessage>{formError}</ErrorMessage><button className="button button-primary button-block" disabled={saving}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Publish role'}</button>
        </div>
      </form>
      <div className="managed-jobs">
        <div className="list-heading"><h2>Posted roles <span className="count-pill">{jobs.length}</span></h2></div>
        <ErrorMessage>{error}</ErrorMessage>
        {busy ? <Loading label="Loading your roles" /> : jobs.length ? <div className="managed-list">{jobs.map((job) => {
          const id = job._id || job.id;
          return <article className="managed-job" key={id}>
            <div className="managed-job-title"><div className="company-mark">{(job.company || job.companyName || 'C').charAt(0).toUpperCase()}</div><div><h3>{job.title}</h3><p>{job.company || job.companyName || 'Company'} · {job.location}</p></div></div>
            <div className="managed-job-actions"><Link className="button button-outline button-small" to={`/recruiter/jobs/${id}/applicants`}>Applicants</Link><button className="button button-outline button-small" onClick={() => startEdit(job)}>Edit</button><button className="button button-danger button-small" onClick={() => { if (window.confirm('Delete this job posting?')) deleteJob(id); }}>Delete</button></div>
          </article>;
        })}</div> : <EmptyState title="No roles posted yet">Add your first opportunity using the form.</EmptyState>}
      </div>
    </div>
  </section>;
}

function ApplicantsPage() {
  const { jobId } = useParams();
  const { busy, error, run } = useRequest();
  const [applications, setApplications] = useState([]);
  const [jobTitle, setJobTitle] = useState('Applicants');
  const loadApplicants = async () => {
    const [jobResponse, applicationsResponse] = await Promise.all([
      api.get(`/jobs/${jobId}`),
      api.get(`/jobs/${jobId}/applications`)
    ]);
    setJobTitle(payload(jobResponse).job.title || 'Applicants');
    const data = payload(applicationsResponse);
    setApplications(data.applications || []);
  };
  useEffect(() => {
    run(loadApplicants);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jobId]);
  const changeStatus = (applicationId, status) => run(async () => {
    await api.patch(`/applications/${applicationId}/status`, { status });
    await loadApplicants();
  });
  const downloadResume = (applicationId) => run(async () => {
    const response = await api.get(`/applications/${applicationId}/resume`, { responseType: 'blob' });
    const disposition = response.headers['content-disposition'] || '';
    const filenameMatch = disposition.match(/filename\*?=(?:UTF-8''|["']?)([^;"']+)/i);
    const filename = filenameMatch ? decodeURIComponent(filenameMatch[1].replace(/["']/g, '').trim()) : `resume-${applicationId}`;
    const objectUrl = window.URL.createObjectURL(response.data);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(objectUrl);
  });

  return <section className="page-wrap dashboard-page">
    <Link className="back-link" to="/recruiter/jobs">← Your roles</Link>
    <PageIntro eyebrow="CANDIDATE PIPELINE" title={jobTitle} description="Review candidates and keep their application status up to date." />
    <ErrorMessage>{error}</ErrorMessage>
    {busy ? <Loading label="Loading applicants" /> : applications.length ? <div className="application-list">{applications.map((application) => {
      const id = application._id || application.id;
      const candidate = application.applicant || application.user || {};
      return <article className="candidate-card" key={id}>
        <div className="candidate-avatar">{(candidate.name || candidate.email || 'A').charAt(0).toUpperCase()}</div>
        <div className="candidate-info"><h3>{candidate.name || 'Candidate'}</h3><p>{candidate.email || 'Email not provided'}</p>{application.coverLetter && <p className="candidate-letter">{application.coverLetter}</p>}
          {application.resumeUrl && <button className="text-link text-button" onClick={() => downloadResume(id)} disabled={busy}>Download resume ↓</button>}
        </div>
        <label className="status-control"><span className="sr-only">Application status</span><select value={application.status || 'SUBMITTED'} onChange={(e) => changeStatus(id, e.target.value)}>{APPLICATION_STATUSES.map((status) => <option key={status}>{status}</option>)}</select></label>
      </article>;
    })}</div> : <EmptyState title="No applications yet">When candidates apply, you’ll find them here.</EmptyState>}
  </section>;
}

function AdminPage() {
  const [users, setUsers] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [tab, setTab] = useState('users');
  const loadDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const [usersResponse, jobsResponse] = await Promise.all([
        api.get('/admin/users'),
        api.get('/jobs?limit=100')
      ]);
      const usersData = payload(usersResponse);
      const jobsData = payload(jobsResponse);
      setUsers(usersData.users || []);
      setJobs(jobsData.jobs || []);
    } catch (requestError) {
      setError(messageFrom(requestError));
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadDashboard(); }, []);

  const changeRole = async (userId, role) => {
    setError('');
    setNotice('');
    try {
      await api.patch(`/admin/users/${userId}/role`, { role });
      setNotice('User role updated.');
      await loadDashboard();
    } catch (requestError) { setError(messageFrom(requestError)); }
  };
  const deleteJob = async (jobId) => {
    setError('');
    setNotice('');
    try {
      await api.delete(`/admin/jobs/${jobId}`);
      setNotice('Job posting removed.');
      await loadDashboard();
    } catch (requestError) { setError(messageFrom(requestError)); }
  };

  return <section className="page-wrap dashboard-page">
    <PageIntro eyebrow="ADMINISTRATION" title="Workspace overview" description="Manage account roles and review published job listings." />
    <div className="admin-stats"><div><span>MEMBERS</span><b>{users.length}</b></div><div><span>LISTED ROLES</span><b>{jobs.length}</b></div><div><span>ROLE TYPES</span><b>03</b></div></div>
    <div className="admin-tabs" role="tablist" aria-label="Admin sections"><button role="tab" aria-selected={tab === 'users'} className={tab === 'users' ? 'active' : ''} onClick={() => setTab('users')}>Users <span>{users.length}</span></button><button role="tab" aria-selected={tab === 'jobs'} className={tab === 'jobs' ? 'active' : ''} onClick={() => setTab('jobs')}>Job listings <span>{jobs.length}</span></button></div>
    <ErrorMessage>{error}</ErrorMessage>{notice && <div className="alert alert-success" role="status">{notice}</div>}
    {loading ? <Loading label="Loading workspace" /> : tab === 'users' ? <div className="table-wrap"><table><thead><tr><th>Member</th><th>Email</th><th>Role</th><th>Joined</th></tr></thead><tbody>{users.map((member) => <tr key={member._id || member.id}><td><div className="table-member"><span className="table-avatar">{(member.name || member.email || 'M').charAt(0).toUpperCase()}</span><b>{member.name || 'Member'}</b></div></td><td>{member.email}</td><td><label className="sr-only" htmlFor={`role-${member._id || member.id}`}>Role for {member.name || member.email}</label><select id={`role-${member._id || member.id}`} className="table-select" value={member.role} onChange={(e) => changeRole(member._id || member.id, e.target.value)}>{ROLES.map((role) => <option key={role}>{role}</option>)}</select></td><td>{member.createdAt ? formatDate(member.createdAt) : '—'}</td></tr>)}</tbody></table>{users.length === 0 && <EmptyState title="No users found">Members will appear here.</EmptyState>}</div> : jobs.length ? <div className="admin-job-list">{jobs.map((job) => {
      const id = job._id || job.id;
      return <article className="admin-job-row" key={id}><div className="company-mark">{(job.company || job.companyName || 'C').charAt(0).toUpperCase()}</div><div className="admin-job-info"><h3>{job.title}</h3><p>{job.company || job.companyName || 'Company'} · {job.location || 'Location not specified'}</p></div><span className="job-type">{formatLabel(job.employmentType || 'Opportunity')}</span><button className="button button-danger button-small" onClick={() => { if (window.confirm('Remove this job posting?')) deleteJob(id); }}>Remove</button></article>;
    })} </div> : <EmptyState title="No job listings">Published roles will appear here for review.</EmptyState>}
  </section>;
}

function PageIntro({ eyebrow, title, description }) {
  return <div className="page-intro"><div className="eyebrow"><span className="eyebrow-line" />{eyebrow}</div><h1>{title}</h1><p>{description}</p></div>;
}

function StatusBadge({ status }) {
  return <span className={`status-badge status-${String(status).toLowerCase()}`}>{formatLabel(status)}</span>;
}

function NotFoundPage() {
  return <section className="not-found"><span className="not-found-mark">404</span><h1>This page took a different turn.</h1><p>Let’s get you back to finding your next opportunity.</p><Link className="button button-primary" to="/">Explore jobs</Link></section>;
}

function formatLabel(value) {
  return String(value || '').toLowerCase().replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Recently' : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function App() {
  return <BrowserRouter><AuthProvider><AppLayout /></AuthProvider></BrowserRouter>;
}
