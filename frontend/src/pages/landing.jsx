import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import VideoCallRoundedIcon from '@mui/icons-material/VideoCallRounded';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import GroupsRoundedIcon from '@mui/icons-material/GroupsRounded';
import ScreenShareRoundedIcon from '@mui/icons-material/ScreenShareRounded';
import ForumRoundedIcon from '@mui/icons-material/ForumRounded';
import mobilePreview from '../assets/mobile.png';
import '../App.css';

export default function LandingPage() {
  const navigate = useNavigate();

  return (
    <main className="landingPageContainer">
      <nav className="siteNav">
        <Link className="brand" to="/" aria-label="Connect home">
          <span className="brandMark"><VideoCallRoundedIcon /></span>
          <span>connect<span className="brandDot">.</span></span>
        </Link>
        <div className="navlist">
          <button className="navTextButton" onClick={() => navigate('/aljk23')}>Join as guest</button>
          <button className="navTextButton" onClick={() => navigate('/auth')}>Sign in</button>
          <button className="navPrimary" onClick={() => navigate('/auth')}>Get started <ArrowForwardRoundedIcon /></button>
        </div>
      </nav>

      <section className="landingMainContainer">
        <div className="heroCopy">
          <div className="eyebrow"><span className="liveDot" /> YOUR PEOPLE, JUST A CALL AWAY</div>
          <h1>Closer, even<br />when <span>miles apart.</span></h1>
          <p>Good conversations deserve to feel face to face. Start a video call, share a moment, and make distance feel a little smaller.</p>
          <div className="heroActions">
            <Link className="heroButton" to="/auth">Start a call <ArrowForwardRoundedIcon /></Link>
            <button className="guestButton" onClick={() => navigate('/aljk23')}>Join as a guest</button>
          </div>
          <div className="heroNote"><span className="avatarStack"><i>J</i><i>M</i><i>A</i></span><span>Simple calls. Real connection.</span></div>
        </div>
        <div className="heroVisual" aria-label="Video call preview">
          <div className="visualGlow" />
          <div className="previewFrame">
            <div className="previewTop"><span className="previewBrand"><VideoCallRoundedIcon /> connect</span><span className="callStatus"><i /> Live room</span></div>
            <img src={mobilePreview} alt="A preview of the video calling experience" />
            <div className="previewBottom"><span><b>✦</b> Your next favorite conversation</span><span className="previewDots">•••</span></div>
          </div>
          <div className="floatCard peopleCard"><span className="floatIcon"><GroupsRoundedIcon /></span><span><b>Room for everyone</b><small>Bring your whole crew</small></span></div>
          <div className="floatCard shareCard"><span className="floatIcon"><ScreenShareRoundedIcon /></span><span><b>Share the moment</b><small>Chat, call & share</small></span></div>
        </div>
      </section>

      <section className="featureStrip" aria-label="Features">
        <div><span className="featureIcon"><GroupsRoundedIcon /></span><span><b>Face to face</b><small>See every smile</small></span></div>
        <div><span className="featureIcon"><ForumRoundedIcon /></span><span><b>Stay in the moment</b><small>Chat while you connect</small></span></div>
        <div className="featureTag">MADE FOR THE PEOPLE WHO MATTER</div>
      </section>
    </main>
  );
}
