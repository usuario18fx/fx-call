import React, { useState } from 'react';
import { CrownHeader } from './components/CrownHeader';
import { PreCallStudio } from './components/PreCallStudio';
import { ActiveMeetingRoom } from './components/ActiveMeetingRoom';
import { JoinMeetingModal } from './components/JoinMeetingModal';
import { ScheduleMeetingModal } from './components/ScheduleMeetingModal';
import { VirtualBackgroundsModal } from './components/VirtualBackgroundsModal';
import { SettingsModal } from './components/SettingsModal';
import { SecurityModal } from './components/SecurityModal';
import { PostCallDebriefModal } from './components/PostCallDebriefModal';
import { MeetingCalendarView } from './components/MeetingCalendarView';
import { AccountProfileView } from './components/AccountProfileView';
import { ZoomMeetingPreviewModal } from './components/ZoomMeetingPreviewModal';
import { MeetingConfig, RoomMode, ScheduledMeeting } from './types';

export function App() {
  const [lang, setLang] = useState<'es' | 'en'>('es');
  const [currentTab, setCurrentTab] = useState<'room' | 'meetings' | 'account'>('room');
  const [roomMode, setRoomMode] = useState<RoomMode>('direct');
  const [isInMeeting, setIsInMeeting] = useState(false);

  // Modals state
  const [isJoinModalOpen, setIsJoinModalOpen] = useState(false);
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [isBackgroundsModalOpen, setIsBackgroundsModalOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [isSecurityModalOpen, setIsSecurityModalOpen] = useState(false);
  const [isDebriefModalOpen, setIsDebriefModalOpen] = useState(false);
  const [activeZoomPreviewRoom, setActiveZoomPreviewRoom] = useState<RoomMode | null>(null);

  // Configuration state
  const [config, setConfig] = useState<MeetingConfig>({
    meetingId: '305 252 5000',
    title: 'Sala Privada FX · 1 a 1',
    hostName: 'Fx User',
    isAudioMuted: false,
    isVideoDisabled: false,
    isMirrorMode: true,
    isHdEnabled: true,
    isNoiseCancellationOn: true,
    isStudioLightingOn: true,
    isTouchUpOn: true,
    alwaysShowPreview: true,
    selectedMicId: 'default-mic',
    selectedCamId: 'facetime-cam',
    selectedSpeakerId: 'default-speaker',
    activeBackground: 'none',
  });

  const toggleLanguage = () => {
    setLang(prev => (prev === 'es' ? 'en' : 'es'));
  };

  const handleStartMeeting = () => {
    setIsInMeeting(true);
  };

  const handleJoinFromModal = (
    meetingId: string,
    name: string,
    audioMuted: boolean,
    videoDisabled: boolean
  ) => {
    setConfig(prev => ({
      ...prev,
      meetingId,
      hostName: name || prev.hostName,
      isAudioMuted: audioMuted,
      isVideoDisabled: videoDisabled,
    }));
    setIsInMeeting(true);
  };

  const handleEndMeeting = () => {
    setIsInMeeting(false);
    setIsDebriefModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-[#070B0E] text-slate-100 flex flex-col selection:bg-sky-500 selection:text-white">
      
      {/* Header bar only visible when not inside full-screen active call */}
      {!isInMeeting && (
        <CrownHeader
          currentTab={currentTab}
          onTabChange={setCurrentTab}
          roomMode={roomMode}
          onRoomModeChange={setRoomMode}
          onOpenSettings={() => setIsSettingsModalOpen(true)}
          onOpenSecurity={() => setIsSecurityModalOpen(true)}
          lang={lang}
          onToggleLang={toggleLanguage}
        />
      )}

      {/* Main View Router */}
      <main className="flex-1 flex flex-col justify-start">
        {isInMeeting ? (
          <ActiveMeetingRoom
            config={config}
            onEndMeeting={handleEndMeeting}
            lang={lang}
          />
        ) : (
          <div className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
            {currentTab === 'room' && (
              <PreCallStudio
                config={config}
                onConfigChange={setConfig}
                onStartMeeting={handleStartMeeting}
                onOpenJoinModal={() => setIsJoinModalOpen(true)}
                onOpenScheduleModal={() => setIsScheduleModalOpen(true)}
                onOpenBackgroundsModal={() => setIsBackgroundsModalOpen(true)}
                onOpenSettings={() => setIsSettingsModalOpen(true)}
                onRoomModeChange={setRoomMode}
                roomMode={roomMode}
                lang={lang}
              />
            )}

            {currentTab === 'meetings' && (
              <MeetingCalendarView
                onStartMeeting={id => {
                  setConfig(prev => ({ ...prev, meetingId: id }));
                  setIsInMeeting(true);
                }}
                onOpenScheduleModal={() => setIsScheduleModalOpen(true)}
                onOpenZoomPreviewModal={type => setActiveZoomPreviewRoom(type)}
                lang={lang}
              />
            )}

            {currentTab === 'account' && (
              <AccountProfileView lang={lang} />
            )}
          </div>
        )}
      </main>

      {/* Global Modals */}
      <JoinMeetingModal
        isOpen={isJoinModalOpen}
        onClose={() => setIsJoinModalOpen(false)}
        onJoin={handleJoinFromModal}
        config={config}
        lang={lang}
      />

      <ScheduleMeetingModal
        isOpen={isScheduleModalOpen}
        onClose={() => setIsScheduleModalOpen(false)}
        onSaveMeeting={() => {}}
        lang={lang}
      />

      <VirtualBackgroundsModal
        isOpen={isBackgroundsModalOpen}
        onClose={() => setIsBackgroundsModalOpen(false)}
        config={config}
        onConfigChange={setConfig}
        lang={lang}
      />

      <SettingsModal
        isOpen={isSettingsModalOpen}
        onClose={() => setIsSettingsModalOpen(false)}
        config={config}
        onConfigChange={setConfig}
        lang={lang}
        onToggleLang={toggleLanguage}
      />

      <SecurityModal
        isOpen={isSecurityModalOpen}
        onClose={() => setIsSecurityModalOpen(false)}
        lang={lang}
      />

      <PostCallDebriefModal
        isOpen={isDebriefModalOpen}
        onClose={() => setIsDebriefModalOpen(false)}
        onReturnToStudio={() => {
          setIsDebriefModalOpen(false);
          setCurrentTab('room');
        }}
        lang={lang}
      />

      {/* Zoom Modal when clicking any of the 3 chamber plaques in MEETING */}
      {activeZoomPreviewRoom && (
        <ZoomMeetingPreviewModal
          isOpen={!!activeZoomPreviewRoom}
          roomType={activeZoomPreviewRoom}
          config={config}
          onClose={() => setActiveZoomPreviewRoom(null)}
          onStartMeeting={mode => {
            setRoomMode(mode);
            setActiveZoomPreviewRoom(null);
            setIsInMeeting(true);
          }}
          lang={lang}
        />
      )}

    </div>
  );
}

export default App;
