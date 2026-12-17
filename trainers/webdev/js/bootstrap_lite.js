/**
 * Offline bundled Bootstrap 5 core CSS subset (Grid 12-cols, Responsive Breakpoints,
 * Flexbox, Spacing, Colors, Cards, Buttons, Navbar, Badges, Alerts, Forms, Lists).
 * Zero external CDN calls -> 100 % offline classroom ready.
 */

export const BOOTSTRAP_LITE_CSS = `
*,*::before,*::after{box-sizing:border-box}
body{margin:0;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;line-height:1.5;color:#1e293b;background:#f8fafc;padding:12px}
h1,h2,h3,h4,h5{margin-top:0;margin-bottom:.5rem;font-weight:700;line-height:1.2}
p{margin-top:0;margin-bottom:.75rem}
.container,.container-fluid{width:100%;margin-left:auto;margin-right:auto;padding-left:.75rem;padding-right:.75rem}
.container{max-width:1140px}
.row{display:flex;flex-wrap:wrap;margin-left:-.5rem;margin-right:-.5rem}
.row>*{flex-shrink:0;width:100%;max-width:100%;padding-left:.5rem;padding-right:.5rem}
.g-2{--bs-gutter:.5rem;row-gap:.5rem}.g-3{--bs-gutter:1rem;row-gap:1rem}.g-4{--bs-gutter:1.5rem;row-gap:1.5rem}
.col{flex:1 0 0%}
.col-1{width:8.333%}.col-2{width:16.666%}.col-3{width:25%}.col-4{width:33.333%}.col-5{width:41.666%}.col-6{width:50%}
.col-7{width:58.333%}.col-8{width:66.666%}.col-9{width:75%}.col-10{width:83.333%}.col-11{width:91.666%}.col-12{width:100%}
@media(min-width:576px){
  .col-sm-3{width:25%}.col-sm-4{width:33.333%}.col-sm-6{width:50%}.col-sm-12{width:100%}
}
@media(min-width:768px){
  .col-md-3{width:25%}.col-md-4{width:33.333%}.col-md-6{width:50%}.col-md-8{width:66.666%}.col-md-12{width:100%}
}
@media(min-width:992px){
  .col-lg-3{width:25%}.col-lg-4{width:33.333%}.col-lg-6{width:50%}.col-lg-8{width:66.666%}.col-lg-12{width:100%}
}
.d-flex{display:flex!important}.flex-column{flex-direction:column!important}.flex-wrap{flex-wrap:wrap!important}
.justify-content-between{justify-content:space-between!important}.justify-content-center{justify-content:center!important}
.align-items-center{align-items:center!important}.gap-1{gap:.25rem!important}.gap-2{gap:.5rem!important}.gap-3{gap:1rem!important}
.p-1{padding:.25rem!important}.p-2{padding:.5rem!important}.p-3{padding:1rem!important}.p-4{padding:1.5rem!important}
.m-1{margin:.25rem!important}.m-2{margin:.5rem!important}.m-3{margin:1rem!important}
.mt-2{margin-top:.5rem!important}.mt-3{margin-top:1rem!important}.mb-2{margin-bottom:.5rem!important}.mb-3{margin-bottom:1rem!important}
.text-center{text-align:center!important}.fw-bold{font-weight:700!important}
.text-white{color:#fff!important}.text-muted{color:#64748b!important}.text-primary{color:#2563eb!important}.text-success{color:#16a34a!important}.text-danger{color:#dc2626!important}
.bg-primary{background-color:#2563eb!important}.bg-success{background-color:#16a34a!important}.bg-danger{background-color:#dc2626!important}
.bg-warning{background-color:#facc15!important;color:#0f172a!important}.bg-info{background-color:#0ea5e9!important}
.bg-dark{background-color:#0f172a!important;color:#f8fafc!important}.bg-light{background-color:#f1f5f9!important}
.rounded{border-radius:.45rem!important}.shadow-sm{box-shadow:0 1px 3px rgba(0,0,0,.12)!important}
.btn{display:inline-block;font-weight:600;text-align:center;cursor:pointer;border:1px solid transparent;padding:.4rem .85rem;font-size:.9rem;border-radius:.4rem;transition:filter .15s}
.btn:hover{filter:brightness(.93)}
.btn-primary{background:#2563eb;color:#fff}.btn-secondary{background:#475569;color:#fff}
.btn-success{background:#16a34a;color:#fff}.btn-danger{background:#dc2626;color:#fff}
.btn-warning{background:#facc15;color:#0f172a}.btn-outline-primary{background:transparent;border-color:#2563eb;color:#2563eb}
.card{background:#fff;border:1px solid #cbd5e1;border-radius:.6rem;overflow:hidden;box-shadow:0 1px 3px rgba(15,23,42,.08)}
.card-body{padding:1rem}.card-title{font-size:1.05rem;font-weight:700;margin-bottom:.4rem}.card-text{font-size:.9rem;color:#334155}
.badge{display:inline-block;padding:.22em .55em;font-size:.76rem;font-weight:700;border-radius:999px;background:#2563eb;color:#fff}
.alert{padding:.75rem 1rem;border-radius:.5rem;margin-bottom:.75rem;border:1px solid transparent;font-size:.9rem}
.alert-info{background:#e0f2fe;border-color:#7dd3fc;color:#075985}
.alert-success{background:#dcfce7;border-color:#86efac;color:#166534}
.alert-warning{background:#fef9c3;border-color:#fde047;color:#854d0e}
.navbar{display:flex;align-items:center;justify-content:space-between;padding:.65rem 1rem;border-radius:.5rem;margin-bottom:.85rem}
.navbar-brand{font-weight:800;font-size:1.05rem;text-decoration:none;color:inherit}
.form-control{display:block;width:100%;padding:.42rem .7rem;font-size:.9rem;border:1px solid #94a3b8;border-radius:.4rem;background:#fff;color:#0f172a}
.list-group{display:flex;flex-direction:column;padding-left:0;margin:0;list-style:none;border-radius:.45rem;overflow:hidden;border:1px solid #cbd5e1}
.list-group-item{padding:.55rem .85rem;background:#fff;border-bottom:1px solid #e2e8f0}
.list-group-item:last-child{border-bottom:none}
`;
