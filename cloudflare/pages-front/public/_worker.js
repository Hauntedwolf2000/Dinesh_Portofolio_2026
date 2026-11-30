// Front door for https://din0ksm2000.pages.dev
// Forwards every request, unchanged, to the "dinesh-portfolio" Worker over a
// service binding (an internal connection; that Worker has no public URL).
export default {
  async fetch(request, env) {
    return env.PORTFOLIO.fetch(request);
  },
};
