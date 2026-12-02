import React, { useEffect, useRef, useState } from "react";
import io from "socket.io-client";
import { Badge, IconButton, TextField } from "@mui/material";
import { Button } from "@mui/material";
import VideocamIcon from "@mui/icons-material/Videocam";
import VideocamOffIcon from "@mui/icons-material/VideocamOff";
import styles from "../styles/videoComponent.module.css";
import CallEndIcon from "@mui/icons-material/CallEnd";
import MicIcon from "@mui/icons-material/Mic";
import MicOffIcon from "@mui/icons-material/MicOff";
import ScreenShareIcon from "@mui/icons-material/ScreenShare";
import StopScreenShareIcon from "@mui/icons-material/StopScreenShare";
import ChatIcon from "@mui/icons-material/Chat";
import VideoCallRoundedIcon from "@mui/icons-material/VideoCallRounded";
import PeopleAltRoundedIcon from "@mui/icons-material/PeopleAltRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import server from "../environment";

const server_url = server;

var connections = {};

const peerConfigConnections = {
  iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
};

export default function VideoMeetComponent() {
  var socketRef = useRef();
  let socketIdRef = useRef();

  let localVideoref = useRef();

  let [videoAvailable, setVideoAvailable] = useState(true);

  let [audioAvailable, setAudioAvailable] = useState(true);

  let [video, setVideo] = useState([]);

  let [audio, setAudio] = useState();

  let [screen, setScreen] = useState();

  let [showModal, setModal] = useState(false);

  let [screenAvailable, setScreenAvailable] = useState();

  let [messages, setMessages] = useState([]);

  let [message, setMessage] = useState("");

  let [newMessages, setNewMessages] = useState(0);

  let [askForUsername, setAskForUsername] = useState(true);

  let [username, setUsername] = useState("");
  let [joinError, setJoinError] = useState("");

  const callTabIdRef = useRef(`${Date.now()}-${Math.random().toString(36).slice(2)}`);
  const callLockActiveRef = useRef(false);
  const callLockKey = `connect-active-call:${window.location.pathname}`;

  const releaseCallLock = () => {
    callLockActiveRef.current = false;
    try {
      const currentLock = JSON.parse(localStorage.getItem(callLockKey) || "null");
      if (currentLock?.tabId === callTabIdRef.current) {
        localStorage.removeItem(callLockKey);
      }
    } catch (error) {
      console.warn("Could not release meeting tab lock", error);
    }
  };

  useEffect(() => {
    const refreshCallLock = () => {
      if (!callLockActiveRef.current) return;
      try {
        const currentLock = JSON.parse(localStorage.getItem(callLockKey) || "null");
        if (currentLock?.tabId === callTabIdRef.current) {
          localStorage.setItem(callLockKey, JSON.stringify({
            tabId: callTabIdRef.current,
            updatedAt: Date.now(),
          }));
        }
      } catch (error) {
        console.warn("Could not refresh meeting tab lock", error);
      }
    };
    const heartbeat = window.setInterval(refreshCallLock, 15000);
    window.addEventListener("pagehide", releaseCallLock);
    return () => {
      window.clearInterval(heartbeat);
      window.removeEventListener("pagehide", releaseCallLock);
      releaseCallLock();
    };
    // This lock belongs to this component instance and meeting URL.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const videoRef = useRef([]);

  let [videos, setVideos] = useState([]);

  // TODO
  // if(isChrome() === false) {

  // }

  useEffect(() => {
    getPermissions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  let getDislayMedia = () => {
    if (screen) {
      if (navigator.mediaDevices.getDisplayMedia) {
        navigator.mediaDevices
          .getDisplayMedia({ video: true, audio: true })
          .then(getDislayMediaSuccess)
          .then((stream) => {})
          .catch((e) => console.log(e));
      }
    }
  };

  const getPermissions = async () => {
    try {
      const videoPermission = await navigator.mediaDevices.getUserMedia({
        video: true,
      });
      if (videoPermission) {
        setVideoAvailable(true);
        console.log("Video permission granted");
      } else {
        setVideoAvailable(false);
        console.log("Video permission denied");
      }

      const audioPermission = await navigator.mediaDevices.getUserMedia({
        audio: true,
      });
      if (audioPermission) {
        setAudioAvailable(true);
        console.log("Audio permission granted");
      } else {
        setAudioAvailable(false);
        console.log("Audio permission denied");
      }

      if (navigator.mediaDevices.getDisplayMedia) {
        setScreenAvailable(true);
      } else {
        setScreenAvailable(false);
      }

      if (videoAvailable || audioAvailable) {
        const userMediaStream = await navigator.mediaDevices.getUserMedia({
          video: videoAvailable,
          audio: audioAvailable,
        });
        if (userMediaStream) {
          window.localStream = userMediaStream;
          if (localVideoref.current) {
            localVideoref.current.srcObject = userMediaStream;
          }
        }
      }
    } catch (error) {
      console.log(error);
    }
  };

  useEffect(() => {
    if (video !== undefined && audio !== undefined) {
      getUserMedia();
      console.log("SET STATE HAS ", video, audio);
    }
  }, [video, audio]);
  let getMedia = () => {
    setVideo(videoAvailable);
    setAudio(audioAvailable);
    connectToSocketServer();
  };

  let getUserMediaSuccess = (stream) => {
    try {
      window.localStream.getTracks().forEach((track) => track.stop());
    } catch (e) {
      console.log(e);
    }

    window.localStream = stream;
    localVideoref.current.srcObject = stream;

    for (let id in connections) {
      if (id === socketIdRef.current) continue;

      connections[id].addStream(window.localStream);

      connections[id].createOffer().then((description) => {
        console.log(description);
        connections[id]
          .setLocalDescription(description)
          .then(() => {
            socketRef.current.emit(
              "signal",
              id,
              JSON.stringify({ sdp: connections[id].localDescription }),
            );
          })
          .catch((e) => console.log(e));
      });
    }

    stream.getTracks().forEach(
      (track) =>
        (track.onended = () => {
          setVideo(false);
          setAudio(false);

          try {
            let tracks = localVideoref.current.srcObject.getTracks();
            tracks.forEach((track) => track.stop());
          } catch (e) {
            console.log(e);
          }

          let blackSilence = (...args) =>
            new MediaStream([black(...args), silence()]);
          window.localStream = blackSilence();
          localVideoref.current.srcObject = window.localStream;

          for (let id in connections) {
            connections[id].addStream(window.localStream);

            connections[id].createOffer().then((description) => {
              connections[id]
                .setLocalDescription(description)
                .then(() => {
                  socketRef.current.emit(
                    "signal",
                    id,
                    JSON.stringify({ sdp: connections[id].localDescription }),
                  );
                })
                .catch((e) => console.log(e));
            });
          }
        }),
    );
  };

  let getUserMedia = () => {
    if ((video && videoAvailable) || (audio && audioAvailable)) {
      navigator.mediaDevices
        .getUserMedia({ video: video, audio: audio })
        .then(getUserMediaSuccess)
        .then((stream) => {})
        .catch((e) => console.log(e));
    } else {
      try {
        let tracks = localVideoref.current.srcObject.getTracks();
        tracks.forEach((track) => track.stop());
      } catch (e) {}
    }
  };

  let getDislayMediaSuccess = (stream) => {
    console.log("HERE");
    try {
      window.localStream.getTracks().forEach((track) => track.stop());
    } catch (e) {
      console.log(e);
    }

    window.localStream = stream;
    localVideoref.current.srcObject = stream;

    for (let id in connections) {
      if (id === socketIdRef.current) continue;

      connections[id].addStream(window.localStream);

      connections[id].createOffer().then((description) => {
        connections[id]
          .setLocalDescription(description)
          .then(() => {
            socketRef.current.emit(
              "signal",
              id,
              JSON.stringify({ sdp: connections[id].localDescription }),
            );
          })
          .catch((e) => console.log(e));
      });
    }

    stream.getTracks().forEach(
      (track) =>
        (track.onended = () => {
          setScreen(false);

          try {
            let tracks = localVideoref.current.srcObject.getTracks();
            tracks.forEach((track) => track.stop());
          } catch (e) {
            console.log(e);
          }

          let blackSilence = (...args) =>
            new MediaStream([black(...args), silence()]);
          window.localStream = blackSilence();
          localVideoref.current.srcObject = window.localStream;

          getUserMedia();
        }),
    );
  };

  let gotMessageFromServer = (fromId, message) => {
    var signal = JSON.parse(message);
    const connection = connections[fromId];

    if (!connection || connection.signalingState === "closed") return;

    if (fromId !== socketIdRef.current) {
      if (signal.sdp) {
        connection
          .setRemoteDescription(new RTCSessionDescription(signal.sdp))
          .then(() => {
            if (signal.sdp.type === "offer") {
              connection
                .createAnswer()
                .then((description) => {
                  connection
                    .setLocalDescription(description)
                    .then(() => {
                      socketRef.current.emit(
                        "signal",
                        fromId,
                        JSON.stringify({
                          sdp: connection.localDescription,
                        }),
                      );
                    })
                    .catch((e) => console.log(e));
                })
                .catch((e) => console.log(e));
            }
          })
          .catch((e) => console.log(e));
      }

      if (signal.ice) {
        connection
          .addIceCandidate(new RTCIceCandidate(signal.ice))
          .catch((e) => console.log(e));
      }
    }
  };

  const createPeerConnection = (peerId) => {
    if (!peerId || peerId === socketIdRef.current) return null;

    const existingConnection = connections[peerId];
    if (existingConnection && existingConnection.signalingState !== "closed") {
      return { connection: existingConnection, created: false };
    }

    const connection = new RTCPeerConnection(peerConfigConnections);
    connections[peerId] = connection;
    connection.onicecandidate = (event) => {
      if (event.candidate && socketRef.current) {
        socketRef.current.emit(
          "signal",
          peerId,
          JSON.stringify({ ice: event.candidate }),
        );
      }
    };
    connection.onaddstream = (event) => {
      setVideos((currentVideos) => {
        const found = currentVideos.some((video) => video.socketId === peerId);
        const updatedVideos = found
          ? currentVideos.map((video) =>
              video.socketId === peerId ? { ...video, stream: event.stream } : video,
            )
          : [...currentVideos, {
              socketId: peerId,
              stream: event.stream,
              autoplay: true,
              playsinline: true,
            }];
        videoRef.current = updatedVideos;
        return updatedVideos;
      });
    };

    if (window.localStream) {
      connection.addStream(window.localStream);
    } else {
      const silentStream = new MediaStream([black(), silence()]);
      window.localStream = silentStream;
      connection.addStream(silentStream);
    }

    return { connection, created: true };
  };

  const createOfferFor = (peerId, connection) => {
    connection
      .createOffer()
      .then((description) => connection.setLocalDescription(description))
      .then(() => {
        if (socketRef.current && connection.signalingState !== "closed") {
          socketRef.current.emit(
            "signal",
            peerId,
            JSON.stringify({ sdp: connection.localDescription }),
          );
        }
      })
      .catch((error) => console.log(error));
  };

  let connectToSocketServer = () => {
    socketRef.current = io.connect(server_url, { secure: false });

    socketRef.current.on("signal", gotMessageFromServer);

    socketRef.current.on("connect", () => {
      socketRef.current.emit("join-call", window.location.href);
      socketIdRef.current = socketRef.current.id;

      socketRef.current.on("chat-message", addMessage);

      socketRef.current.on("user-left", (id) => {
        if (connections[id]) {
          connections[id].close();
          delete connections[id];
        }
        videoRef.current = videoRef.current.filter((video) => video.socketId !== id);
        setVideos((videos) => videos.filter((video) => video.socketId !== id));
      });

      socketRef.current.on("user-joined", (id, clients) => {
        const peerIds = [...new Set(clients || [])].filter(
          (peerId) => peerId && peerId !== socketIdRef.current,
        );
        const newConnections = [];

        peerIds.forEach((peerId) => {
          const result = createPeerConnection(peerId);
          if (result?.created) newConnections.push([peerId, result.connection]);
        });

        // Only the socket that just joined offers to the participants already in the room.
        if (id === socketIdRef.current) {
          newConnections.forEach(([peerId, connection]) => {
            createOfferFor(peerId, connection);
          });
        }
      });
    });
  };

  let silence = () => {
    let ctx = new AudioContext();
    let oscillator = ctx.createOscillator();
    let dst = oscillator.connect(ctx.createMediaStreamDestination());
    oscillator.start();
    ctx.resume();
    return Object.assign(dst.stream.getAudioTracks()[0], { enabled: false });
  };
  let black = ({ width = 640, height = 480 } = {}) => {
    let canvas = Object.assign(document.createElement("canvas"), {
      width,
      height,
    });
    canvas.getContext("2d").fillRect(0, 0, width, height);
    let stream = canvas.captureStream();
    return Object.assign(stream.getVideoTracks()[0], { enabled: false });
  };

  let handleVideo = () => {
    setVideo(!video);
    // getUserMedia();
  };
  let handleAudio = () => {
    setAudio(!audio);
    // getUserMedia();
  };

  useEffect(() => {
    if (screen !== undefined) {
      getDislayMedia();
    }
  }, [screen]);
  let handleScreen = () => {
    setScreen(!screen);
  };

  let handleEndCall = () => {
    try {
      let tracks = localVideoref.current.srcObject.getTracks();
      tracks.forEach((track) => track.stop());
    } catch (e) {}
    releaseCallLock();
    window.location.href = "/";
  };

  let openChat = () => {
    setModal(true);
    setNewMessages(0);
  };
  let closeChat = () => {
    setModal(false);
  };
  let handleMessage = (e) => {
    setMessage(e.target.value);
  };

  const addMessage = (data, sender, socketIdSender) => {
    setMessages((prevMessages) => [
      ...prevMessages,
      { sender: sender, data: data },
    ]);
    if (socketIdSender !== socketIdRef.current) {
      setNewMessages((prevNewMessages) => prevNewMessages + 1);
    }
  };

  let sendMessage = () => {
    console.log(socketRef.current);
    socketRef.current.emit("chat-message", message, username);
    setMessage("");

    // this.setState({ message: "", sender: username })
  };

  let connect = () => {
    try {
      const activeCall = JSON.parse(localStorage.getItem(callLockKey) || "null");
      const lockIsFresh = activeCall && Date.now() - activeCall.updatedAt < 120000;
      if (lockIsFresh && activeCall.tabId !== callTabIdRef.current) {
        setJoinError("This meeting is already open in another tab. Switch to that tab or leave the call there before joining here.");
        return;
      }
      localStorage.setItem(callLockKey, JSON.stringify({
        tabId: callTabIdRef.current,
        updatedAt: Date.now(),
      }));
      callLockActiveRef.current = true;
    } catch (error) {
      console.warn("Could not claim meeting tab lock", error);
    }
    setJoinError("");
    setAskForUsername(false);
    getMedia();
  };

  return askForUsername ? (
    <main className={styles.lobbyPage}>
      <section className={styles.lobbyCard}>
        <a className={styles.lobbyBrand} href="/"><span><VideoCallRoundedIcon /></span>connect<span className={styles.brandDot}>.</span></a>
        <div className={styles.lobbyHeading}>
          <div className={styles.lobbyEyebrow}>VIDEO MEETING</div>
          <h1>Ready to join?</h1>
          <p>Choose how you’ll appear to everyone in the room.</p>
        </div>
        <div className={styles.lobbyPreview}>
          <video ref={localVideoref} autoPlay muted playsInline />
          {!videoAvailable && <div className={styles.previewFallback}><VideocamOffIcon /><span>Camera is off</span></div>}
          <div className={styles.previewLive}><span /> Preview</div>
        </div>
        <TextField
          fullWidth
          label="Your name"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && username.trim()) connect(); }}
          autoComplete="name"
        />
        {joinError && <p className={styles.joinError} role="alert">{joinError}</p>}
        <Button className={styles.joinButton} fullWidth variant="contained" onClick={connect} disabled={!username.trim()}>
          Join meeting <VideoCallRoundedIcon />
        </Button>
      </section>
    </main>
  ) : (
    <main className={styles.meetVideoContainer}>
      <header className={styles.meetingHeader}>
        <a className={styles.meetingBrand} href="/"><VideoCallRoundedIcon /><span>connect</span></a>
        <div className={styles.meetingHeaderCenter}><span className={styles.liveIndicator} /> <span>LIVE CALL</span><span className={styles.headerDivider} />{window.location.pathname.slice(1)}</div>
        <div className={styles.participantCount}><PeopleAltRoundedIcon /><span>{videos.length + 1} participant{videos.length === 0 ? "" : "s"}</span></div>
      </header>

      <div className={`${styles.callLayout} ${showModal ? styles.withChat : ""}`}>
        <section className={styles.videoStage}>
          {videos.length === 0 && <div className={styles.waitingMessage}><span className={styles.waitingPulse} /><span>Waiting for others to join</span></div>}
          <div className={styles.videoGrid}>
            <article className={`${styles.videoTile} ${styles.localTile}`}>
              <video ref={localVideoref} autoPlay muted playsInline />
              {!video && <div className={styles.cameraOff}><span>{username.trim().charAt(0).toUpperCase() || "Y"}</span><small>Camera off</small></div>}
              <div className={styles.tileLabel}><span className={styles.youBadge}>YOU</span><span>{username}</span>{!audio && <MicOffIcon />}</div>
            </article>
            {videos.map((participant, index) => (
              <article className={styles.videoTile} key={participant.socketId}>
                <video
                  data-socket={participant.socketId}
                  ref={(ref) => { if (ref && participant.stream) ref.srcObject = participant.stream; }}
                  autoPlay
                  playsInline
                />
                <div className={styles.tileLabel}><span className={styles.guestAvatar}>{index + 1}</span><span>Guest {index + 1}</span><MicIcon /></div>
              </article>
            ))}
          </div>
        </section>

        {showModal && (
          <aside className={styles.chatRoom}>
            <div className={styles.chatHeader}><div><span>Meeting chat</span><small>{messages.length} message{messages.length === 1 ? "" : "s"}</small></div><IconButton aria-label="Close chat" onClick={() => setModal(false)}><CloseRoundedIcon /></IconButton></div>
            <div className={styles.chattingDisplay}>
              {messages.length ? messages.map((item, index) => (
                <div className={styles.chatMessage} key={`${item.sender}-${index}`}><strong>{item.sender}</strong><p>{item.data}</p></div>
              )) : <div className={styles.emptyChat}><ChatIcon /><p>No messages yet</p><span>Send a message to everyone in the call.</span></div>}
            </div>
            <form className={styles.chattingArea} onSubmit={(e) => { e.preventDefault(); if (message.trim()) sendMessage(); }}>
              <TextField fullWidth size="small" value={message} onChange={(e) => setMessage(e.target.value)} label="Write a message" />
              <Button type="submit" variant="contained" disabled={!message.trim()}>Send</Button>
            </form>
          </aside>
        )}
      </div>

      <footer className={styles.callControls}>
        <div className={styles.controlGroup}>
          <div className={styles.controlItem}><IconButton aria-label={audio ? "Mute microphone" : "Turn on microphone"} className={`${styles.controlButton} ${!audio ? styles.controlOff : ""}`} onClick={handleAudio}>{audio ? <MicIcon /> : <MicOffIcon />}</IconButton><span>{audio ? "Mute" : "Unmute"}</span></div>
          <div className={styles.controlItem}><IconButton aria-label={video ? "Turn off camera" : "Turn on camera"} className={`${styles.controlButton} ${!video ? styles.controlOff : ""}`} onClick={handleVideo}>{video ? <VideocamIcon /> : <VideocamOffIcon />}</IconButton><span>{video ? "Camera" : "Start video"}</span></div>
          {screenAvailable && <div className={styles.controlItem}><IconButton aria-label={screen ? "Stop sharing" : "Share screen"} className={`${styles.controlButton} ${screen ? styles.controlActive : ""}`} onClick={handleScreen}>{screen ? <StopScreenShareIcon /> : <ScreenShareIcon />}</IconButton><span>{screen ? "Stop share" : "Share"}</span></div>}
          <div className={styles.controlItem}><Badge badgeContent={newMessages} color="error"><IconButton aria-label={showModal ? "Close chat" : "Open chat"} className={`${styles.controlButton} ${showModal ? styles.controlActive : ""}`} onClick={() => { setModal(!showModal); setNewMessages(0); }}><ChatIcon /></IconButton></Badge><span>Chat</span></div>
          <div className={`${styles.controlItem} ${styles.endCallItem}`}><IconButton aria-label="Leave call" className={`${styles.controlButton} ${styles.endCallButton}`} onClick={handleEndCall}><CallEndIcon /></IconButton><span>Leave</span></div>
        </div>
      </footer>
    </main>
  );
}
