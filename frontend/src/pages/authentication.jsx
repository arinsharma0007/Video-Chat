import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Alert, Button, Snackbar, TextField } from '@mui/material';
import VideoCallRoundedIcon from '@mui/icons-material/VideoCallRounded';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import GroupsRoundedIcon from '@mui/icons-material/GroupsRounded';
import { AuthContext } from '../contexts/AuthContext';
import '../App.css';

export default function Authentication() {
  const navigate = useNavigate();
  const [username, setUsername] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [name, setName] = React.useState('');
  const [error, setError] = React.useState('');
  const [message, setMessage] = React.useState('');
  const [formState, setFormState] = React.useState(0);
  const [open, setOpen] = React.useState(false);
  const { handleRegister, handleLogin } = React.useContext(AuthContext);

  const handleAuth = async (event) => {
    event.preventDefault();
    setError('');
    try {
      if (formState === 0) {
        const result = await handleLogin(username, password);
        if (result?.success) navigate('/home');
      } else {
        const result = await handleRegister(name, username, password);
        setMessage(result || 'Account created. You can sign in now.');
        setOpen(true);
        setFormState(0);
        setPassword('');
      }
    } catch (err) {
      setError(err?.response?.data?.message || 'Something went wrong. Please try again.');
    }
  };

  return (
    <main className="authPage">
      <section className="authStory">
        <Link className="brand authBrand" to="/"><span className="brandMark"><VideoCallRoundedIcon /></span><span>connect<span className="brandDot">.</span></span></Link>
        <div className="authStoryCopy"><div className="authPeopleIcon"><GroupsRoundedIcon /></div><p className="eyebrow">A LITTLE CLOSER, EVERY DAY</p><h1>Make room for<br /><span>good conversations.</span></h1><p>Catch up, laugh out loud, and be there for the moments that matter.</p></div>
        <span className="authStoryFoot">A better kind of face time.</span>
      </section>
      <section className="authFormSide">
        <Link className="authBack" to="/"><ArrowBackRoundedIcon /> Back to home</Link>
        <div className="authCard">
          <div className="authMobileBrand"><Link className="brand" to="/"><span className="brandMark"><VideoCallRoundedIcon /></span><span>connect<span className="brandDot">.</span></span></Link></div>
          <div className="authHeading"><span className="authSmallMark"><VideoCallRoundedIcon /></span><h2>{formState === 0 ? 'Welcome back' : 'Create your account'}</h2><p>{formState === 0 ? 'Sign in to pick up where you left off.' : 'A few details and you’re ready to connect.'}</p></div>
          <div className="authTabs"><button className={formState === 0 ? 'active' : ''} onClick={() => { setFormState(0); setError(''); }}>Sign in</button><button className={formState === 1 ? 'active' : ''} onClick={() => { setFormState(1); setError(''); }}>Create account</button></div>
          <form className="authForm" onSubmit={handleAuth}>
            {formState === 1 && <TextField required fullWidth label="Your name" autoComplete="name" value={name} onChange={e => setName(e.target.value)} />}
            <TextField required fullWidth label="Username" autoComplete="username" value={username} onChange={e => setUsername(e.target.value)} />
            <TextField required fullWidth label="Password" type="password" autoComplete={formState === 0 ? 'current-password' : 'new-password'} value={password} onChange={e => setPassword(e.target.value)} />
            {error && <Alert severity="error">{error}</Alert>}
            <Button type="submit" fullWidth variant="contained" endIcon={<VideoCallRoundedIcon />}>{formState === 0 ? 'Sign in' : 'Create account'}</Button>
          </form>
          <p className="authFootnote">By continuing, you agree to use Connect kindly.</p>
        </div>
      </section>
      <Snackbar open={open} autoHideDuration={4000} onClose={() => setOpen(false)}><Alert onClose={() => setOpen(false)} severity="success" variant="filled">{message}</Alert></Snackbar>
    </main>
  );
}
