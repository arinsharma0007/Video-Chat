import React, { useContext, useState } from 'react';
import withAuth from '../utils/withAuth';
import { useNavigate } from 'react-router-dom';
import '../App.css';
import { Button, IconButton, TextField, Tooltip } from '@mui/material';
import RestoreIcon from '@mui/icons-material/Restore';
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded';
import VideoCallRoundedIcon from '@mui/icons-material/VideoCallRounded';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import LockRoundedIcon from '@mui/icons-material/LockRounded';
import { AuthContext } from '../contexts/AuthContext';

function HomeComponent() {
  const navigate = useNavigate();
  const [meetingCode, setMeetingCode] = useState('');
  const { addToUserHistory } = useContext(AuthContext);
  const handleJoinVideoCall = async (event) => {
    event.preventDefault();
    const code = meetingCode.trim();
    if (!code) return;
    await addToUserHistory(code);
    navigate(`/${code}`);
  };

  return (
    <main className="homePage">
      <header className="navBar">
        <a className="brand" href="/home"><span className="brandMark"><VideoCallRoundedIcon /></span><span>connect<span className="brandDot">.</span></span></a>
        <div className="homeNavActions">
          <Button startIcon={<RestoreIcon />} onClick={() => navigate('/history')} className="historyButton">History</Button>
          <Tooltip title="Sign out"><IconButton aria-label="Sign out" onClick={() => { localStorage.removeItem('token'); navigate('/auth'); }}><LogoutRoundedIcon /></IconButton></Tooltip>
        </div>
      </header>
      <section className="meetContainer">
        <div className="leftPanel">
          <div>
            <div className="eyebrow"><span className="liveDot" /> YOUR SPACE TO CONNECT</div>
            <h2>Make time for<br /><span>your people.</span></h2>
            <p>Start a new room or enter a code to join someone who’s already waiting.</p>
            <form className="meetingJoin" onSubmit={handleJoinVideoCall}>
              <TextField value={meetingCode} onChange={e => setMeetingCode(e.target.value)} label="Meeting code" placeholder="e.g. coffee-with-maya" variant="outlined" />
              <Button type="submit" variant="contained" endIcon={<ArrowForwardRoundedIcon />} disabled={!meetingCode.trim()}>Join room</Button>
            </form>
            <div className="homePrivacy"><LockRoundedIcon /> Your conversations stay between you.</div>
          </div>
        </div>
        <div className="rightPanel"><img src="/logo3.png" alt="A video call illustration" /><div className="homePhotoLabel"><span className="liveDot" /> Ready when you are</div></div>
      </section>
    </main>
  );
}

export default withAuth(HomeComponent);
