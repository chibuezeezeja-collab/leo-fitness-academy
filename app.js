(() => {
  const client = window.supabase.createClient(
    window.LEO_SUPABASE_URL,
    window.LEO_SUPABASE_PUBLISHABLE_KEY
  );
  const $ = (id) => document.getElementById(id);
  $("year").textContent = new Date().getFullYear();

  async function refresh() {
    const { data: { user } } = await client.auth.getUser();
    $("member-status").textContent = user
      ? `Signed in as ${user.email}. Membership access is checked by the database.`
      : "You are browsing as a visitor.";
    await loadLessons();
  }
  async function loadLessons() {
    const target = $("lessons");
    const { data, error } = await client.from("lessons")
      .select("id,title,description,video_url,is_premium")
      .order("created_at", { ascending: false });
    if (error) {
      target.innerHTML = "<p>Lessons are not configured yet. Please check the setup guide.</p>";
      return;
    }
    if (!data || data.length === 0) {
      target.innerHTML = "<p>New lessons will appear here soon.</p>";
      return;
    }
    target.replaceChildren();
    data.forEach((lesson) => {
      const item = document.createElement("article");
      item.className = "lesson";
      const title = document.createElement("h3");
      title.textContent = lesson.title;
      const desc = document.createElement("p");
      desc.textContent = lesson.description || "";
      item.append(title, desc);
      if (lesson.is_premium) {
        const note = document.createElement("p");
        note.className = "muted";
        note.textContent = "Premium lesson — active membership required.";
        item.append(note);
      } else if (lesson.video_url) {
        const link = document.createElement("a");
        link.href = lesson.video_url;
        link.target = "_blank";
        link.rel = "noopener";
        link.textContent = "Watch free lesson";
        item.append(link);
      }
      target.append(item);
    });
  }

  $("auth-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const email = $("email").value.trim();
    const password = $("password").value;
    const { error } = await client.auth.signUp({ email, password });
    $("auth-message").textContent = error ? error.message : "Account created. Check your email if confirmation is enabled.";
    await refresh();
  });
  $("signin").addEventListener("click", async () => {
    const { error } = await client.auth.signInWithPassword({
      email: $("email").value.trim(),
      password: $("password").value
    });
    $("auth-message").textContent = error ? error.message : "You are signed in.";
    await refresh();
  });
  $("signout").addEventListener("click", async () => {
    const { error } = await client.auth.signOut();
    $("auth-message").textContent = error ? error.message : "You are signed out.";
    await refresh();
  });
  refresh();
})();