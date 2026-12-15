import sys, os
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.units import mm
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.enums import TA_LEFT
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (BaseDocTemplate, PageTemplate, Frame, Paragraph, Spacer,
                                Table, TableStyle, PageBreak, KeepTogether, NextPageTemplate)
from reportlab.graphics.shapes import Drawing, Rect, String, Line

F = "/usr/share/fonts/truetype/dejavu/"
pdfmetrics.registerFont(TTFont("Sans", F + "DejaVuSans.ttf"))
pdfmetrics.registerFont(TTFont("Sans-B", F + "DejaVuSans-Bold.ttf"))
pdfmetrics.registerFont(TTFont("Serif-B", F + "DejaVuSerif-Bold.ttf"))
pdfmetrics.registerFontFamily("Sans", normal="Sans", bold="Sans-B", italic="Sans", boldItalic="Sans-B")

NAVY = colors.HexColor("#14325C")
TEAL = colors.HexColor("#D9541C")  # brand orange (text-safe shade)
SUN = colors.HexColor("#FBB321")  # brand yellow
INK = colors.HexColor("#1F2933")
MUTED = colors.HexColor("#5B6770")
LINE = colors.HexColor("#D9E1E7")
TINT = colors.HexColor("#FFF4EA")
WARN = colors.HexColor("#FFF4E0")

W, H = A4
M = 20 * mm

ss = {
    "h1": ParagraphStyle("h1", fontName="Serif-B", fontSize=17, leading=22, textColor=NAVY, spaceBefore=4, spaceAfter=8),
    "h2": ParagraphStyle("h2", fontName="Sans-B", fontSize=11.5, leading=15, textColor=TEAL, spaceBefore=10, spaceAfter=4),
    "p": ParagraphStyle("p", fontName="Sans", fontSize=9.6, leading=14.2, textColor=INK, spaceAfter=6),
    "b": ParagraphStyle("b", fontName="Sans", fontSize=9.6, leading=14, textColor=INK, leftIndent=12, bulletIndent=2, spaceAfter=2.5),
    "cell": ParagraphStyle("cell", fontName="Sans", fontSize=8.6, leading=11.6, textColor=INK),
    "cellb": ParagraphStyle("cellb", fontName="Sans-B", fontSize=8.6, leading=11.6, textColor=INK),
    "head": ParagraphStyle("head", fontName="Sans-B", fontSize=8.6, leading=11.6, textColor=colors.white),
    "small": ParagraphStyle("small", fontName="Sans", fontSize=8, leading=11, textColor=MUTED),
    "callout": ParagraphStyle("callout", fontName="Sans", fontSize=9.6, leading=14, textColor=INK),
}

def P(t, s="p"): return Paragraph(t, ss[s])
def bullets(items): return [Paragraph(i, ss["b"], bulletText="•") for i in items]

def table(rows, widths, head=True, zebra=True, pad=5):
    data = []
    for r_i, r in enumerate(rows):
        st = "head" if (head and r_i == 0) else "cell"
        data.append([c if not isinstance(c, str) else Paragraph(c, ss[st]) for c in r])
    t = Table(data, colWidths=widths, repeatRows=1 if head else 0)
    cmds = [("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("LINEBELOW", (0, 0), (-1, -1), 0.5, LINE),
            ("TOPPADDING", (0, 0), (-1, -1), 5), ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ("TOPPADDING", (0, 1), (-1, -1), pad), ("BOTTOMPADDING", (0, 1), (-1, -1), pad),
            ("LEFTPADDING", (0, 0), (-1, -1), 6), ("RIGHTPADDING", (0, 0), (-1, -1), 6)]
    if head: cmds.append(("BACKGROUND", (0, 0), (-1, 0), NAVY))
    if zebra:
        for i in range(1 if head else 0, len(rows)):
            if i % 2 == 0: cmds.append(("BACKGROUND", (0, i), (-1, i), TINT))
    t.setStyle(TableStyle(cmds))
    return t

def callout(text, bg=TINT, bar=TEAL):
    t = Table([[Paragraph(text, ss["callout"])]], colWidths=[W - 2 * M])
    t.setStyle(TableStyle([("BACKGROUND", (0, 0), (-1, -1), bg), ("LINEBEFORE", (0, 0), (0, -1), 3, bar),
                           ("LEFTPADDING", (0, 0), (-1, -1), 10), ("RIGHTPADDING", (0, 0), (-1, -1), 10),
                           ("TOPPADDING", (0, 0), (-1, -1), 8), ("BOTTOMPADDING", (0, 0), (-1, -1), 8)]))
    return t

LOGO_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "brand")

def logo_img(name):
    from reportlab.lib.utils import ImageReader
    return ImageReader(os.path.join(LOGO_DIR, name))

def cover(c, doc):
    c.saveState()
    split = H * 0.50
    c.setFillColor(colors.white); c.rect(0, split, W, H - split, fill=1, stroke=0)
    c.setFillColor(NAVY); c.rect(0, 0, W, split, fill=1, stroke=0)
    c.setFillColor(SUN); c.rect(0, split - 2.2 * mm, W, 2.2 * mm, fill=1, stroke=0)
    img = logo_img("umbrella-foundation-tanzania-logo.png")
    iw, ih = img.getSize(); lw = W - 2 * M - 20 * mm; lh = lw * ih / iw
    c.drawImage(img, M + 4 * mm, split + (H - split - lh) / 2 + 4 * mm, lw, lh, mask="auto")
    c.setFillColor(SUN); c.setFont("Sans-B", 10); c.drawString(M, split - 20 * mm, "PROJECT PROPOSAL")
    c.setFillColor(colors.white); c.setFont("Serif-B", 30)
    y = split - 36 * mm
    for line in ["Website for The Umbrella", "Foundation Tanzania"]:
        c.drawString(M, y, line); y -= 12.5 * mm
    c.setFont("Sans", 12.5); c.setFillColor(colors.HexColor("#D5DEEA"))
    c.drawString(M, y - 2 * mm, "A bilingual, mobile-first website that turns a movement")
    c.drawString(M, y - 8.5 * mm, "into an institution people can trust.")
    c.setFont("Sans", 9.5)
    rows = [("Prepared for", "The Umbrella Foundation Tanzania"),
            ("Prepared by", "Annotech"),
            ("Date", "15 December 2026"),
            ("Version", "1.1 (for approval)")]
    yy = 36 * mm
    for k, v in rows:
        c.setFillColor(colors.HexColor("#9FB8C9")); c.drawString(M, yy, k)
        c.setFillColor(colors.white); c.drawString(M + 32 * mm, yy, v); yy -= 6.2 * mm
    c.restoreState()

def page(c, doc):
    c.saveState()
    c.setFillColor(NAVY); c.rect(0, H - 9 * mm, W, 9 * mm, fill=1, stroke=0)
    c.setFillColor(colors.white); c.setFont("Sans-B", 7.5)
    c.drawString(M, H - 6 * mm, "THE UMBRELLA FOUNDATION TANZANIA  |  WEBSITE PROPOSAL")
    c.setFont("Sans", 7.5); c.drawRightString(W - M, H - 6 * mm, "Annotech  |  December 2026")
    img = logo_img("umbrella-foundation-tanzania-logo.png"); iw, ih = img.getSize()
    lw = 30 * mm; c.drawImage(img, M, 4.5 * mm, lw, lw * ih / iw, mask="auto")
    c.setStrokeColor(LINE); c.line(M, 18 * mm, W - M, 18 * mm)
    c.setFillColor(MUTED); c.setFont("Sans", 7.5)
    c.drawCentredString(W / 2, 8.5 * mm, "Confidential: prepared for The Umbrella Foundation Tanzania")
    c.drawRightString(W - M, 8.5 * mm, str(doc.page))
    c.restoreState()

def swatch(col):
    d = Drawing(12 * mm, 4 * mm); d.add(Rect(0, 0, 12 * mm, 3.2 * mm, fillColor=col, strokeColor=None, rx=1.5, ry=1.5)); return d

def gantt():
    rows = [("M1 Foundations", 0, 1, NAVY), ("M2 Pages and components", 0.5, 2, NAVY),
            ("M3 CMS and content flow", 1, 2, NAVY), ("M4 Donations and form", 1, 2, NAVY),
            ("M5 Real content (foundation)", 1, 4, SUN), ("Domain and accounts (foundation)", 0, 4, SUN),
            ("M6 Testing and acceptance", 3, 4, TEAL), ("M7 Launch", 4, 4.6, TEAL), ("M8 Handover", 4.6, 5, TEAL)]
    lw, cw = 58 * mm, (W - 2 * M - 58 * mm) / 5
    rh = 7 * mm
    h = rh * (len(rows) + 1) + 4
    d = Drawing(W - 2 * M, h)
    for wk in range(5):
        x = lw + wk * cw
        d.add(Rect(x, 0, cw, h - rh, fillColor=TINT if wk % 2 == 0 else colors.white, strokeColor=None))
        d.add(String(x + cw / 2, h - rh + 6, "Week %d" % (wk + 1), fontName="Sans-B", fontSize=8, fillColor=NAVY, textAnchor="middle"))
    for i, (name, a, b, col) in enumerate(rows):
        y = h - rh * (i + 2)
        d.add(String(0, y + 2.4 * mm, name, fontName="Sans", fontSize=8, fillColor=INK))
        d.add(Rect(lw + a * cw + 1, y + 1.4 * mm, (b - a) * cw - 2, rh - 2.8 * mm, fillColor=col, strokeColor=None, rx=2, ry=2))
    d.add(Line(lw, 0, lw, h - rh, strokeColor=LINE))
    return d

def build(out):
    doc = BaseDocTemplate(out, pagesize=A4, leftMargin=M, rightMargin=M, topMargin=18 * mm, bottomMargin=22 * mm,
                          title="The Umbrella Foundation Tanzania: Website Project Proposal", author="Annotech",
                          subject="Website project proposal")
    fr = Frame(M, 22 * mm, W - 2 * M, H - 40 * mm, id="f")
    doc.addPageTemplates([PageTemplate("cover", [Frame(0, 0, W, H)], onPage=cover),
                          PageTemplate("body", [fr], onPage=page)])
    CW = W - 2 * M
    s = [NextPageTemplate("body"), PageBreak()]

    s += [P("1. Executive summary", "h1"),
          P("The Umbrella Foundation Tanzania began in 2025 as <i>The Umbrella</i>, a human-interest video series by "
            "broadcaster and content creator Esco Donald Mkandawile. His followers, the <b>Wana-Umbrella</b>, crowdfunded "
            "help for people in hardship. In 2026 the movement became a registered NGO, and three months later it won "
            "<b>CSR Initiative of the Year</b> at the Tanzania Marketing Awards."),
          P("Today the foundation's public presence lives on the founder's personal TikTok (about 440,000 followers) and "
            "Instagram accounts. That built the movement, but partners, sponsors and new supporters need one official "
            "place that proves the foundation is real, shows what it has done, and gives one safe way to donate."),
          P("Annotech proposes a <b>bilingual (Swahili first, English), mobile-first website</b> that does exactly that:"),
          *bullets(["<b>Trust:</b> registration, the 2026 award and a dated record of real activities, each with proof.",
                    "<b>Safe giving:</b> one official M-Pesa channel showing the registered name, protected against tampering and fake accounts.",
                    "<b>Stories:</b> a monthly story the foundation's own team can publish from a phone, with consent built in.",
                    "<b>Speed:</b> under 3 seconds on a mid-range phone on 3G, where most visitors arrive from TikTok."]),
          Spacer(1, 6),
          table([["", "Summary"],
                 ["Timeline", "About 5 weeks from approval; target launch week of 18 January 2027"],
                 ["Technology", "Astro static site, Sanity content system, Cloudflare hosting"],
                 ["Running cost", "Near zero: free hosting plans; the main yearly cost is the .or.tz domain"],
                 ["Ownership", "Domain, hosting and content accounts registered in the foundation's name"]],
                [32 * mm, CW - 32 * mm]),
          Spacer(1, 8),
          callout("<b>Decision requested:</b> approve this proposal and the documentation in the project repository so the build can begin (section 14)."),
          PageBreak()]

    s += [P("2. Background and our understanding", "h1"),
          P("How it started", "h2"),
          table([["Date", "Milestone"],
                 ["2025", "<i>The Umbrella</i> video series begins in Dar es Salaam; Wana-Umbrella crowdfund small-business capital and family aid"],
                 ["28 Apr 2026", "A student's story goes viral, leading to a campaign with university leadership to reinstate his studies"],
                 ["13 Aug 2026", "Official NGO registration announced, alongside a shoe drive for 70+ people in Msata (Pwani)"],
                 ["26 Sep 2026", "#TheUmbrellaWalk in Arusha, sponsored by CRDB Bank"],
                 ["3 Oct 2026", "Shortlisted for CSR Initiative of the Year, Tanzania Marketing Awards"],
                 ["13 Nov 2026", "Wins CSR Initiative of the Year at the gala at Mlimani City, Dar es Salaam"],
                 ["12 Dec 2026", "First business-growth training for small-business beneficiaries"]],
                [28 * mm, CW - 28 * mm]),
          P("Source: the foundation's questionnaire answers, December 2026. Dates will be confirmed against documents before publishing.", "small"),
          P("What the website must solve", "h2"),
          table([["Challenge", "Why it matters"],
                 ["Trust in a person, not yet in an institution", "Partners and sponsors need registration, governance and a track record they can check"],
                 ["Name confusion", "Several unrelated “Umbrella Foundations” exist (Nepal, Uganda, India, the US)"],
                 ["Donation fraud", "Popular creators are often impersonated by fake accounts asking for money"],
                 ["Dignity of beneficiaries", "Stories involve vulnerable people, including children and students"],
                 ["Mobile, Swahili-first audience", "Most visitors arrive from TikTok and Instagram, on phones and slow networks"]],
                [58 * mm, CW - 58 * mm]),
          P("Inspiration: UNDP, scaled to reality", "h2"),
          P("We borrow the <b>structure</b> of UNDP's sites, not their size: a few clear focus areas, a page per activity "
            "that states where, when, who funded it and what changed, pages for the places the foundation works, and a "
            "“partner with us” offer. We leave out big dashboards and global statistics. A new foundation earns "
            "trust with a few documented, dated activities."),
          PageBreak()]

    s += [P("3. Objectives and success measures", "h1"),
          table([["Objective", "Measure, 90 days after launch"],
                 ["Prove the foundation is real", "Every public fact (registration, award, totals) is backed by a document"],
                 ["Safe, simple giving", "Donation steps reachable in at most 2 taps from any page"],
                 ["Bring in partners and volunteers", "At least 1 partner or volunteer inquiry per month through the site"],
                 ["Keep the site alive", "At least 1 new story published per month by the foundation's own team"],
                 ["Fast on real phones", "Home and Get Involved load in under 3 seconds on throttled 3G"],
                 ["Be found", "A search for “The Umbrella Foundation Tanzania” returns the site first"]],
                [62 * mm, CW - 62 * mm]),
          P("Targets are proposals; we will agree them with the foundation at kickoff.", "small"),
          P("4. Proposed solution", "h1"),
          P("Pages (each in Swahili and English)", "h2"),
          table([["Page", "What it contains"],
                 ["Home", "Mission, trust strip (registration and award with proof), three focus areas, latest stories, places, Donate"],
                 ["About", "How it started, founder, mission and vision, timeline, registration details, partners"],
                 ["Programs and Stories", "One page per activity: what, where, when, who funded it, outcome, link to the original post"],
                 ["Get Involved", "Donate by M-Pesa, volunteer, partner (what a company gets in return)"],
                 ["Contact", "Phone, WhatsApp, email, official accounts, help line, inquiry form"],
                 ["Privacy and Consent", "What data is collected, how beneficiary photos and stories are handled"]],
                [38 * mm, CW - 38 * mm]),
          P("Key features", "h2"),
          *bullets(["<b>Protected donation details.</b> The M-Pesa number and the registered name payers must see cannot be changed "
                    "by an ordinary editor. Every change needs the foundation lead plus a second person confirming by phone, and "
                    "the site refuses to publish details that have not been verified.",
                    "<b>Official accounts list</b> on every page, with a warning that the foundation only asks for money through the one number on the site.",
                    "<b>Consent built into publishing.</b> A story cannot go live without confirmed written consent and a named approver; first names by default.",
                    "<b>Only verified facts shown.</b> The registration number and the award appear only once their proof is in place.",
                    "<b>Editor-friendly.</b> The team publishes a story from a phone in about 15 minutes; the site updates itself in about 2 minutes.",
                    "<b>Inquiry form</b> for donors, volunteers, partners and media, protected from spam, delivered to the foundation's inbox, with nothing stored on servers.",
                    "<b>Link previews</b> that look right when shared on WhatsApp, Instagram and Facebook."]),
          PageBreak()]

    s += [P("5. Technology", "h1"),
          table([["Part", "Choice", "Why"],
                 ["Website", "Astro (static site)", "Pre-built pages load fastest on weak mobile networks and have little to break or attack"],
                 ["Content system", "Sanity (free plan)", "Editors use a simple web dashboard on phone or laptop, no developer needed"],
                 ["Hosting", "Cloudflare Pages (free plan)", "Global network, automatic HTTPS, instant rollback, preview links for review"],
                 ["Form", "One Cloudflare function + Turnstile", "Spam protection without annoying puzzles; no database"],
                 ["Analytics", "Cloudflare Web Analytics", "Visitor counts without cookies, so no cookie banner"]],
                [27 * mm, 45 * mm, CW - 72 * mm]),
          Spacer(1, 4),
          P("Why not WordPress? It suits teams with no developer after launch, but needs constant plugin and security "
            "updates and is slower on 3G. Since Annotech stays involved, the static approach gives a faster, safer site at lower cost."),
          P("6. Scope", "h1"),
          table([["Phase 1 (this proposal)", "Phase 2 (later, if traffic justifies it)", "Not included"],
                 ["Six pages in Swahili and English<br/>Story publishing by the team<br/>Donation instructions (M-Pesa)<br/>Inquiry form<br/>SEO and link previews<br/>Editor training and handover",
                  "Online payment gateway<br/>Annual or impact report page<br/>Newsletter<br/>Story search and filters",
                  "User accounts or donor dashboards<br/>Public “request help” form<br/>Custom admin panel<br/>Self-hosted video"]],
                [CW / 3] * 3, zebra=False),
          P("7. Deliverables", "h1"),
          *bullets(["Live website on the foundation's domain, in Swahili and English",
                    "Content system set up with roles, and 3 to 5 launch stories loaded",
                    "Protected donation section and working inquiry form",
                    "Project documentation (11 documents, already prepared): plan, architecture, content model, security, operations, editor guide, testing",
                    "Recorded editor training session and a one-page editor checklist",
                    "All accounts transferred to the foundation with two-factor authentication on"]),
          PageBreak()]

    s += [P("8. Timeline", "h1"),
          P("About five weeks from approval. If approved by <b>18 December 2026</b>, the target launch is the "
            "<b>week of 18 January 2027</b>, allowing for the holiday period. Building is fast; the pace is set by the "
            "foundation's documents, photos and consents."),
          gantt(),
          Spacer(1, 4),
          table([["", "Colour key"],
                 [swatch(NAVY), "Annotech build work"], [swatch(SUN), "Foundation inputs (content, documents, domain)"], [swatch(TEAL), "Testing, launch and handover"]],
                [20 * mm, CW - 20 * mm]),
          P("9. Roles and responsibilities", "h1"),
          table([["Annotech", "The Umbrella Foundation Tanzania"],
                 [Paragraph("• Design and build the website<br/>• Set up hosting, content system, form and security<br/>"
                            "• Load launch content and test on real phones<br/>• Weekly 20-minute check-in<br/>"
                            "• Train editors and hand over accounts", ss["cell"]),
                  Paragraph("• Name a content owner (plus backup) and a story approver<br/>• Supply documents, photos and written consents<br/>"
                            "• Register the domain in the foundation's name<br/>• Confirm payment details (two people)<br/>"
                            "• Review previews and sign off content in both languages", ss["cell"])]],
                [CW / 2, CW / 2], zebra=False),
          PageBreak()]

    s += [P("10. What we need from the foundation", "h1"),
          P("Most of this can arrive while we build. Items marked <b>before launch</b> are required to go live."),
          table([["Item", "Needed"],
                 ["Founder's name spelling as on official documents (Esco or Esko)", "Week 1"],
                 ["Screenshot of the M-Pesa name payers see, and the two people who approve payment changes", "Week 2"],
                 ["Public email address and the inbox for form messages", "Week 2"],
                 ["Content owner, backup, story approver, and which language is written first", "Week 2"],
                 ["Registration certificate (type, number, registering body)", "Before launch"],
                 ["Award proof: link to the organiser's post or a photo of the certificate", "Before launch"],
                 ["Photos for 3 to 5 activities, with written consent on file", "Before launch"],
                 ["Full links to the best TikTok and Instagram posts", "Before launch"],
                 ["Help line for people asking for help", "Before launch"],
                 ["Domain umbrellafoundation.or.tz registered in the foundation's name", "Before launch"],
                 ["Legal check of the privacy notice (data protection) and the fundraising permit", "Before launch"],
                 ["Records behind the TZS 108.1 million total (optional: shown only if backed)", "Optional"],
                 ["Permission and logos for named partners (CRDB Bank, Safari Avventura Arusha)", "Optional"]],
                [CW - 32 * mm, 32 * mm]),
          P("11. Investment", "h1"),
          P("Running costs", "h2"),
          table([["Item", "Cost"],
                 ["Hosting, content delivery, HTTPS (Cloudflare Pages)", "Free plan"],
                 ["Content system (Sanity)", "Free plan"],
                 ["Spam protection, form email, analytics (Cloudflare)", "Free plan"],
                 ["Domain umbrellafoundation.or.tz", "Yearly registrar fee (quote to be obtained)"],
                 ["People", "About 2 hours per story; about 2 hours a month of technical upkeep"]],
                [CW - 62 * mm, 62 * mm]),
          P("Professional fees", "h2"),
          table([["Item", "Amount (TZS)"],
                 ["Phase 1 design, build, launch and handover", "[ to be completed by Annotech ]"],
                 ["Optional monthly support after launch", "[ to be completed by Annotech ]"],
                 ["Payment terms", "[ to be completed by Annotech ]"]],
                [CW - 62 * mm, 62 * mm]),
          PageBreak()]

    s += [P("12. Risks and how we manage them", "h1"),
          table([["Risk", "How we manage it"],
                 ["Fake accounts or a copied site asking for money", "One official number, payer name shown, official-accounts list on every page, two-person change procedure, same details in the Instagram bio"],
                 ["Unverified claims damage partner trust", "Facts appear only with proof; the site will not publish unverified details"],
                 ["Harm to beneficiaries from public stories", "Written consent and an approver required for every story; first names; removal within 48 hours on request"],
                 ["Content arrives late (the most common delay)", "We build with placeholders; launch with 3 stories; weekly check-in; clear list of needs"],
                 ["Legal obligations (fundraising, personal data)", "Lawyer reviews the privacy notice and permit position before launch"],
                 ["Dependence on one person", "Backup editor, written runbook, accounts in the foundation's name, shared password manager"]],
                [56 * mm, CW - 56 * mm]),
          P("13. Acceptance and handover", "h1"),
          P("The site is accepted when every check in the testing plan passes, including:"),
          *bullets(["Every public fact is verified or removed",
                    "All pages work in Swahili and English, with the language switch",
                    "Payment details match the M-Pesa screenshot and the Instagram bio, confirmed by two people and a small test payment",
                    "Form messages arrive in the inbox and spam is blocked",
                    "Home and Get Involved load in under 3 seconds on throttled 3G",
                    "A foundation editor publishes a story alone during training",
                    "Domain, hosting and content accounts are owned by the foundation with two-factor authentication"]),
          Spacer(1, 4),
          KeepTogether([P("14. Next steps and approval", "h1"),
                        *bullets(["Approve this proposal and the project documentation",
                                  "Name the content owner and send the week 1 and week 2 items (section 10)",
                                  "Annotech starts the build the next working day"]),
                        Spacer(1, 10),
                        table([["", "For The Umbrella Foundation Tanzania", "For Annotech"],
                               ["Name", "", ""], ["Title", "", ""], ["Signature", "", ""], ["Date", "", ""]],
                              [26 * mm, (CW - 26 * mm) / 2, (CW - 26 * mm) / 2], zebra=False, pad=11)])]

    doc.build(s)

build(sys.argv[1])
