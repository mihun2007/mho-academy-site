(function () {
  const adminLinks = Array.from(document.querySelectorAll('[data-admin-link="true"]'));
  if (!adminLinks.length) return;

  window.FirebaseSharedReady
    .then(({ auth, onAuthStateChanged, getUserProfile, userHasAdminAccess }) => {
      onAuthStateChanged(auth, async (user) => {
        if (!user) {
          adminLinks.forEach((link) => link.classList.add('hidden'));
          return;
        }

        const profile = await getUserProfile(user.uid);
        const canAccessAdmin = userHasAdminAccess(profile, user.email);
        adminLinks.forEach((link) => link.classList.toggle('hidden', !canAccessAdmin));
      });
    })
    .catch((error) => {
      console.error('Failed to initialize public auth links:', error);
      adminLinks.forEach((link) => link.classList.add('hidden'));
    });
})();
