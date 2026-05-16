import { SignIn } from '@clerk/react';

export function LoginPage() {
  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'var(--bg)',
      backgroundImage: 'var(--scanline)',
    }}>
      <div>
        <h1 style={{
          textAlign: 'center',
          marginBottom: '2rem',
          fontSize: '2rem',
          fontWeight: 800,
          letterSpacing: '-0.02em',
          color: 'var(--accent)',
        }}>
          loop
        </h1>
        <SignIn
          appearance={{
            variables: {
              colorBackground: '#0d1f3c',
              colorPrimary: '#00d4ff',
              colorText: '#ffffff',
              colorTextSecondary: 'rgba(255,255,255,0.6)',
              colorInputBackground: 'rgba(255,255,255,0.05)',
              colorInputText: '#ffffff',
            },
          }}
          routing="hash"
          afterSignInUrl="/"
        />
      </div>
    </div>
  );
}
