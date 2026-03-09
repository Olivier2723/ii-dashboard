/**
 * Inflection Intelligence Dashboard
 * Parses embedded data tags in signal pages and generates visualizations
 * Works with Webflow's dark theme (#0f1923) and gold accents (#c9a227)
 */

(function() {
  'use strict';

  // Configuration
  const CONFIG = {
    TAG_REGEX: /\[([A-Z]+):([^\]]+)\]/g,
    WAIT_FOR_DOM: 3000, // Wait for signal template JS to run
    COLORS: {
      gold: '#c9a227',
      dark: '#0f1923',
      darkBg: '#1a2235',
      border: '#2a3a50',
      text: '#ffffff',
      textMuted: '#8899aa',
      critical: '#ff4444',
      high: '#ff9944',
      medium: '#c9a227',
      low: '#666677',
      bullish: '#44dd88',
      neutral: '#8899aa',
      bearish: '#ff6666'
    }
  };

  /**
   * Inject inline styles for dashboard components
   */
  function injectStyles() {
    if (document.getElementById('ii-dashboard-styles')) return;

    const style = document.createElement('style');
    style.id = 'ii-dashboard-styles';
    style.textContent = `
      .ii-dashboard-panel {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
        gap: 16px;
        margin-bottom: 24px;
        padding: 16px;
        background: rgba(26, 34, 53, 0.5);
        border: 1px solid ${CONFIG.COLORS.border};
        border-radius: 12px;
        animation: fadeIn 0.3s ease-in-out;
      }

      @media (max-width: 640px) {
        .ii-dashboard-panel {
          grid-template-columns: repeat(2, 1fr);
          gap: 12px;
        }
      }

      .ii-stat-card {
        display: flex;
        flex-direction: column;
        align-items: center;
        text-align: center;
        padding: 16px 12px;
        background: rgba(201, 162, 39, 0.08);
        border: 1px solid rgba(201, 162, 39, 0.2);
        border-radius: 8px;
        transition: all 0.2s ease;
        min-width: 120px;
      }

      .ii-stat-card:hover {
        background: rgba(201, 162, 39, 0.12);
        border-color: rgba(201, 162, 39, 0.4);
      }

      .ii-stat-value {
        font-size: 28px;
        font-weight: 700;
        color: ${CONFIG.COLORS.gold};
        margin: 8px 0;
        line-height: 1;
      }

      .ii-stat-label {
        font-size: 11px;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        color: ${CONFIG.COLORS.text};
        margin-bottom: 8px;
      }

      .ii-stat-context {
        font-size: 10px;
        color: ${CONFIG.COLORS.textMuted};
        font-style: italic;
        margin-top: 6px;
      }

      .ii-trend-item {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 8px 12px;
        background: rgba(26, 34, 53, 0.5);
        border-radius: 6px;
        font-size: 13px;
        margin-right: 12px;
        margin-bottom: 8px;
      }

      .ii-trend-arrow {
        font-size: 16px;
        font-weight: bold;
        width: 20px;
        text-align: center;
      }

      .ii-trend-up { color: ${CONFIG.COLORS.bullish}; }
      .ii-trend-down { color: ${CONFIG.COLORS.bearish}; }
      .ii-trend-stable { color: ${CONFIG.COLORS.neutral}; }

      .ii-trend-metric {
        font-weight: 600;
        color: ${CONFIG.COLORS.text};
      }

      .ii-trend-period {
        font-size: 11px;
        color: ${CONFIG.COLORS.textMuted};
        margin-left: 4px;
      }

      .ii-impact-list {
        margin: 12px 0;
        padding: 0;
        list-style: none;
      }

      .ii-impact-item {
        display: flex;
        align-items: flex-start;
        gap: 10px;
        padding: 10px 0;
        font-size: 13px;
        color: ${CONFIG.COLORS.text};
      }

      .ii-impact-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        margin-top: 6px;
        flex-shrink: 0;
      }

      .ii-impact-critical { background: ${CONFIG.COLORS.critical}; }
      .ii-impact-high { background: ${CONFIG.COLORS.high}; }
      .ii-impact-medium { background: ${CONFIG.COLORS.medium}; }
      .ii-impact-low { background: ${CONFIG.COLORS.low}; }

      .ii-proba-gauge {
        width: 100%;
        max-width: 320px;
        margin: 16px 0;
      }

      .ii-proba-bar {
        display: flex;
        gap: 1px;
        height: 24px;
        margin-bottom: 8px;
        border-radius: 4px;
        overflow: hidden;
      }

      .ii-proba-segment {
        flex: 1;
        display: flex;
        align-items: center;
        justify-content: center;
        color: #000;
        font-size: 11px;
        font-weight: 600;
      }

      .ii-proba-segment-bullish { background: ${CONFIG.COLORS.bullish}; }
      .ii-proba-segment-neutral { background: ${CONFIG.COLORS.neutral}; }
      .ii-proba-segment-bearish { background: ${CONFIG.COLORS.bearish}; }

      .ii-proba-labels {
        display: flex;
        justify-content: space-between;
        font-size: 11px;
        font-weight: 500;
        color: ${CONFIG.COLORS.textMuted};
      }

      .ii-score-radar {
        display: flex;
        flex-direction: column;
        align-items: center;
        padding: 24px;
        margin: 16px 0;
        background: rgba(26, 34, 53, 0.5);
        border: 1px solid ${CONFIG.COLORS.border};
        border-radius: 12px;
      }

      .ii-score-value {
        font-size: 48px;
        font-weight: 700;
        color: ${CONFIG.COLORS.gold};
        text-align: center;
        margin-bottom: 12px;
      }

      .ii-score-label {
        font-size: 12px;
        color: ${CONFIG.COLORS.textMuted};
        text-transform: uppercase;
        letter-spacing: 1px;
      }

      @keyframes fadeIn {
        from {
          opacity: 0;
          transform: translateY(-8px);
        }
        to {
          opacity: 1;
          transform: translateY(0);
        }
      }

      .ii-hidden {
        display: none !important;
      }
    `;
    document.head.appendChild(style);
  }

  /**
   * Tag Parser: Extracts data tags from text content
   */
  class TagParser {
    constructor() {
      this.tags = [];
    }

    /**
     * Parse all tags from a text node
     * @param {string} text - Text content to parse
     * @returns {Object} Parsed tags organized by type
     */
    parse(text) {
      const result = {
        stats: [],
        trends: [],
        impacts: [],
        probas: [],
        raw: text
      };

      let match;
      const regex = new RegExp(CONFIG.TAG_REGEX.source, 'g');

      while ((match = regex.exec(text)) !== null) {
        const [fullTag, type, content] = match;
        const params = content.split('|');

        switch (type) {
          case 'STAT':
            result.stats.push({
              label: params[0],
              value: params[1],
              unit: params[2],
              context: params[3] || '',
              fullTag
            });
            break;
          case 'TREND':
            result.trends.push({
              metric: params[0],
              direction: params[1],
              percentage: params[2],
              period: params[3] || '',
              fullTag
            });
            break;
          case 'IMPACT':
            result.impacts.push({
              severity: params[0],
              description: params[1],
              fullTag
            });
            break;
          case 'PROBA':
            result.probas.push({
              bullish: parseInt(params[0], 10),
              neutral: parseInt(params[1], 10),
              bearish: parseInt(params[2], 10),
              fullTag
            });
            break;
        }
      }

      return result;
    }

    /**
     * Remove tags from text while preserving structure
     * @param {string} text - Original text
     * @param {Array} tags - Tags to remove
     * @returns {string} Cleaned text
     */
    cleanText(text, tags) {
      let cleaned = text;
      tags.forEach(tag => {
        cleaned = cleaned.replace(tag.fullTag, '').trim();
      });
      // Remove extra whitespace
      cleaned = cleaned.replace(/\s+/g, ' ').trim();
      return cleaned;
    }
  }

  /**
   * Renderer: Creates HTML for visualizations
   */
  class Renderer {
    /**
     * Render a stat card
     * @param {Object} stat - Stat data
     * @returns {string} HTML
     */
    static renderStatCard(stat) {
      const value = `${stat.value}${stat.unit || ''}`;
      return `
        <div class="ii-stat-card">
          <div class="ii-stat-label">${this._escape(stat.label)}</div>
          <div class="ii-stat-value">${this._escape(value)}</div>
          ${stat.context ? `<div class="ii-stat-context">${this._escape(stat.context)}</div>` : ''}
        </div>
      `.trim();
    }

    /**
     * Render a trend indicator
     * @param {Object} trend - Trend data
     * @returns {string} HTML
     */
    static renderTrend(trend) {
      let arrow = '→';
      let arrowClass = 'ii-trend-stable';

      if (trend.direction === 'up') {
        arrow = '▲';
        arrowClass = 'ii-trend-up';
      } else if (trend.direction === 'down') {
        arrow = '▼';
        arrowClass = 'ii-trend-down';
      }

      return `
        <div class="ii-trend-item">
          <span class="ii-trend-arrow ${arrowClass}">${arrow}</span>
          <span class="ii-trend-metric">${this._escape(trend.metric)}</span>
          <span>${this._escape(trend.percentage)}%</span>
          ${trend.period ? `<span class="ii-trend-period">${this._escape(trend.period)}</span>` : ''}
        </div>
      `.trim();
    }

    /**
     * Render an impact item
     * @param {Object} impact - Impact data
     * @returns {string} HTML
     */
    static renderImpact(impact) {
      const severityMap = {
        critical: 'ii-impact-critical',
        high: 'ii-impact-high',
        medium: 'ii-impact-medium',
        low: 'ii-impact-low'
      };
      const dotClass = severityMap[impact.severity] || 'ii-impact-low';

      return `
        <li class="ii-impact-item">
          <div class="ii-impact-dot ${dotClass}"></div>
          <span>${this._escape(impact.description)}</span>
        </li>
      `.trim();
    }

    /**
     * Render probability gauge
     * @param {Object} proba - Probability data
     * @returns {string} HTML
     */
    static renderProba(proba) {
      const total = proba.bullish + proba.neutral + proba.bearish;
      const bullishPct = total > 0 ? Math.round((proba.bullish / total) * 100) : 0;
      const neutralPct = total > 0 ? Math.round((proba.neutral / total) * 100) : 0;
      const bearishPct = total > 0 ? Math.round((proba.bearish / total) * 100) : 0;

      return `
        <div class="ii-proba-gauge">
          <div class="ii-proba-bar">
            <div class="ii-proba-segment ii-proba-segment-bullish" style="flex: ${proba.bullish}">${bullishPct}%</div>
            <div class="ii-proba-segment ii-proba-segment-neutral" style="flex: ${proba.neutral}">${neutralPct}%</div>
            <div class="ii-proba-segment ii-proba-segment-bearish" style="flex: ${proba.bearish}">${bearishPct}%</div>
          </div>
          <div class="ii-proba-labels">
            <span>Haussier</span>
            <span>Neutre</span>
            <span>Baissier</span>
          </div>
        </div>
      `.trim();
    }

    /**
     * Render a dashboard panel with multiple visualizations
     * @param {Object} parsed - Parsed tag data
     * @returns {string} HTML
     */
    static renderDashboard(parsed) {
      if (!parsed.stats.length && !parsed.trends.length && !parsed.impacts.length && !parsed.probas.length) {
        return '';
      }

      let html = '<div class="ii-dashboard-panel">';

      // Render stats
      parsed.stats.forEach(stat => {
        html += this.renderStatCard(stat);
      });

      html += '</div>';

      // Render trends
      if (parsed.trends.length) {
        html += '<div style="margin: 12px 0;">';
        parsed.trends.forEach(trend => {
          html += this.renderTrend(trend);
        });
        html += '</div>';
      }

      // Render impacts
      if (parsed.impacts.length) {
        html += '<ul class="ii-impact-list">';
        parsed.impacts.forEach(impact => {
          html += this.renderImpact(impact);
        });
        html += '</ul>';
      }

      // Render probability gauge
      parsed.probas.forEach(proba => {
        html += this.renderProba(proba);
      });

      return html;
    }

    /**
     * Escape HTML special characters
     * @param {string} text - Text to escape
     * @returns {string} Escaped text
     */
    static _escape(text) {
      const div = document.createElement('div');
      div.textContent = text;
      return div.innerHTML;
    }
  }

  /**
   * Score Radar: Renders score visualization from hidden div data
   */
  class ScoreRadar {
    /**
     * Extract and render score from hidden data
     * @param {Element} container - Container to render into
     */
    static render(container) {
      try {
        const scoreDiv = document.querySelector('.div-block-5');
        if (!scoreDiv) return;

        // Try to extract score data (adjust selector if needed)
        const scoreText = scoreDiv.textContent;
        const scoreMatch = scoreText.match(/strategic_signal_score[:\s=]+(\d+)/i);
        const totalMatch = scoreText.match(/score_total[:\s=]+(\d+)/i);

        if (!scoreMatch) return;

        const score = parseInt(scoreMatch[1], 10);
        const total = totalMatch ? parseInt(totalMatch[1], 10) : 100;

        const html = `
          <div class="ii-score-radar">
            <div class="ii-score-value">${score}/${total}</div>
            <div class="ii-score-label">Signal Score</div>
          </div>
        `;

        container.insertAdjacentHTML('beforeend', html);
      } catch (e) {
        console.log('ScoreRadar: Could not render score');
      }
    }
  }

  /**
   * Dashboard Processor: Main orchestrator
   */
  class DashboardProcessor {
    constructor() {
      this.parser = new TagParser();
    }

    /**
     * Process a signal section
     * @param {Element} section - Section element
     */
    processSectionBody(section) {
      const body = section.querySelector('.ii-section-body');
      if (!body) return;

      // Get all text nodes
      const textContent = body.innerText || body.textContent;
      const parsed = this.parser.parse(textContent);

      if (!parsed.stats.length && !parsed.trends.length && !parsed.impacts.length && !parsed.probas.length) {
        return;
      }

      // Generate visualization
      const dashboard = Renderer.renderDashboard(parsed);
      if (!dashboard) return;

      // Insert dashboard before text content
      body.insertAdjacentHTML('afterbegin', dashboard);

      // Clean tags from visible text
      const allTags = [
        ...parsed.stats,
        ...parsed.trends,
        ...parsed.impacts,
        ...parsed.probas
      ];

      if (allTags.length) {
        this._cleanTagsFromDOM(body, allTags);
      }
    }

    /**
     * Process resume block
     * @param {Element} resume - Resume block element
     */
    processResumeBlock(resume) {
      if (!resume) return;

      const textContent = resume.innerText || resume.textContent;
      const parsed = this.parser.parse(textContent);

      if (!parsed.stats.length) return;

      // Render stats as a horizontal row
      let html = '<div class="ii-dashboard-panel" style="grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));"">';
      parsed.stats.forEach(stat => {
        html += Renderer.renderStatCard(stat);
      });
      html += '</div>';

      resume.insertAdjacentHTML('afterbegin', html);

      // Clean tags
      const allTags = [...parsed.stats];
      this._cleanTagsFromDOM(resume, allTags);
    }

    /**
     * Clean tags from DOM text
     * @param {Element} element - Element to clean
     * @param {Array} tags - Tags to remove
     */
    _cleanTagsFromDOM(element, tags) {
      const walk = document.createTreeWalker(
        element,
        NodeFilter.SHOW_TEXT,
        null
      );

      const nodesToProcess = [];
      let node;

      while ((node = walk.nextNode())) {
        nodesToProcess.push(node);
      }

      nodesToProcess.forEach(textNode => {
        let text = textNode.textContent;
        tags.forEach(tag => {
          text = text.replace(tag.fullTag, '');
        });

        // Clean extra whitespace
        text = text.replace(/\s+/g, ' ').trim();

        if (text !== textNode.textContent) {
          textNode.textContent = text;
        }
      });
    }

    /**
     * Run processor on all sections
     */
    run() {
      try {
        injectStyles();

        // Process all signal sections
        const sections = document.querySelectorAll('.ii-signal-section');
        sections.forEach(section => this.processSectionBody(section));

        // Process resume block
        const resume = document.querySelector('.ii-resume-block');
        if (resume) {
          this.processResumeBlock(resume);
        }

        // Try to render score
        const container = document.querySelector('.ii-sections-container');
        if (container) {
          ScoreRadar.render(container);
        }
      } catch (e) {
        console.error('Dashboard Error:', e);
      }
    }
  }

  /**
   * Initialize when DOM is ready
   */
  function init() {
    // Wait for signal template JS to run
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function() {
        setTimeout(() => {
          const processor = new DashboardProcessor();
          processor.run();
        }, CONFIG.WAIT_FOR_DOM);
      });
    } else {
      setTimeout(() => {
        const processor = new DashboardProcessor();
        processor.run();
      }, CONFIG.WAIT_FOR_DOM);
    }
  }

  // Start initialization
  init();

})();
