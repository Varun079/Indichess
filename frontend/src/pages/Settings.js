import React from 'react';
import SideNav from '../components/SideNav';
// import '../component-styles/Home.css'; 

const Settings = () => {
    return (
        <div className="flex justify-center p-8 w-full h-full">
            <div className="w-full max-w-2xl">
                <h1 className="text-3xl font-bold mb-6" style={{ color: 'var(--text-color)' }}>Settings</h1>

                <div className="p-6 rounded-lg shadow-lg mb-6 border" style={{ backgroundColor: 'var(--panel-bg)', borderColor: 'var(--border-color)' }}>
                    <h2 className="text-xl font-bold mb-4 border-b pb-2" style={{ color: 'var(--text-color)', borderColor: 'var(--border-color)' }}>User Profile</h2>

                    <div className="flex items-center gap-6">
                        <div className="w-24 h-24 rounded-full flex items-center justify-center text-3xl overflow-hidden border-2 border-chess-green" style={{ backgroundColor: 'var(--bg-color)', color: 'var(--text-color)' }}>
                            <img
                                src={`https://ui-avatars.com/api/?name=${JSON.parse(localStorage.getItem("user") || '"User"')}&background=random&size=128`}
                                alt="Profile"
                                className="w-full h-full object-cover"
                            />
                        </div>
                        <div>
                            <div className="text-sm uppercase font-bold tracking-wider mb-1" style={{ color: 'var(--text-color)', opacity: 0.7 }}>Username</div>
                            <div className="text-2xl font-bold tracking-wide" style={{ color: 'var(--text-color)' }}>
                                {JSON.parse(localStorage.getItem("user") || '"Guest"')}
                            </div>
                            <div className="mt-2 text-chess-green font-semibold">Online</div>
                        </div>
                    </div>
                </div>

                <div className="p-6 rounded-lg shadow-lg border opacity-70" style={{ backgroundColor: 'var(--panel-bg)', borderColor: 'var(--border-color)' }}>
                    <h2 className="text-xl font-bold mb-4 border-b pb-2" style={{ color: 'var(--text-color)', borderColor: 'var(--border-color)' }}>App Preferences</h2>
                    <p className="italic" style={{ color: 'var(--text-color)', opacity: 0.6 }}>More settings coming soon...</p>
                </div>
            </div>
        </div>
    );
};

export default Settings;
