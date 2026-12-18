// Public project-page configuration.
window.TACIT_CONFIG = {
  showAuthors: true,
  showPublicationStatus: false,
  publicationStatus: '',
  authors: [
    { name: 'Yanhou Lai', href: 'https://www.ic.is.tohoku.ac.jp/members/' },
    { name: 'Fucai Zhu', href: 'https://www.ic.is.tohoku.ac.jp/members/' },
    { name: 'Ruiqiang Wang', href: 'https://www.ic.is.tohoku.ac.jp/members/' },
    { name: 'Koichi Hashimoto', href: 'https://www.ic.is.tohoku.ac.jp/professor/en/' }
  ],
  affiliation: { name: 'Tohoku University', href: 'https://www.tohoku.ac.jp/en/' },
  citationYear: '2026',
  arxivId: '2609.24507',
  arxivClass: 'cs.RO',
  links: {
    paper: { enabled: true, href: 'https://arxiv.org/abs/2609.24507', label: 'Paper · arXiv', icon: 'paper', external: true },
    code: { enabled: false, href: '', label: 'Code · forthcoming', icon: 'code' },
    video: { enabled: true, href: '#paper-video', label: 'Video', icon: 'video' },
    bibtex: { enabled: true, href: '#citation', label: 'BibTeX', icon: 'quote' }
  }
};
