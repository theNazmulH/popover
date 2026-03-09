/*!
 * jquery.popover.js — Smart Tooltip / Popover Plugin
 * Author: Nazmul Hussain
 * website: www.nazmu.me
 * Email: thenazmulh@gmail.com
 * ─────────────────────────────────────────────────────────────────────────────
 * Requires: jQuery 1.9+
 * Usage:
 *
 *   // Auto-init via data attributes (recommended):
 *   //   <button data-popover="#my-tip">Open</button>
 *   //   <div id="my-tip" class="popover-box">…content…</div>
 *   $.popover.init();
 *
 *   // Manual init on a specific trigger set:
 *   $('[data-popover]').popover();
 *
 *   // With options:
 *   $('[data-popover]').popover({
 *     placement  : 'bottom',   // preferred: 'top'|'bottom'|'left'|'right'|'auto'
 *     gap        : 12,         // px gap between trigger and tooltip
 *     edgePad    : 10,         // min px from viewport edge
 *     arrowSize  : 9,          // must match CSS --popover-arrow-size
 *     activeClass: 'is-active',
 *     visibleClass:'is-visible',
 *     onOpen     : function($tip, $trig) {},
 *     onClose    : function($tip, $trig) {}
 *   });
 *
 *   // Programmatic control:
 *   $.popover.close();              // close whatever is open
 *   $.popover.open($triggerEl);     // open by trigger jQuery object
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * Markup conventions
 *   • Trigger: any element with [data-popover="#id"] pointing to the box
 *   • Box:     any element — plugin moves it into the fixed container on init
 *   • Close button inside box: add class  data-popover-close  attribute
 *
 * CSS requirements (include popover.css or write your own):
 *   .popover-box               — hidden state  (visibility:hidden, opacity:0)
 *   .popover-box.is-visible    — visible state (visibility:visible, opacity:1)
 *   .popover-box.pos-top/bottom/left/right — arrow direction
 * ─────────────────────────────────────────────────────────────────────────────
 */
;(function ($, window, document, undefined) {
  'use strict';

  /* ── Default options ──────────────────────────────────────────────────── */
  var DEFAULTS = {
    placement   : 'auto',       // preferred placement; 'auto' = smart detection
    gap         : 12,           // px space between trigger edge and popover
    edgePad     : 10,           // min px to keep from viewport edges
    arrowSize   : 9,            // matches CSS --popover-arrow-size
    activeClass : 'is-active',  // added to trigger when open
    visibleClass: 'is-visible', // added to box when open
    onOpen      : null,         // callback(  $box, $trigger )
    onClose     : null          // callback(  $box, $trigger )
  };

  /* ── Shared singleton state ───────────────────────────────────────────── */
  var $container = null;  // fixed mount point injected into <body>
  var $activeBox = null;  // currently open popover box
  var $activeTrig= null;  // trigger that opened it
  var activeOpts = null;  // options used for the open instance
  var resizeTimer= null;
  var globalBound= false; // document/window listeners registered once

  /* ══════════════════════════════════════════════════════════════════════════
     _ensureContainer()
     Creates the fixed <div> that all popover boxes are reparented into.
     This sidesteps overflow:hidden and z-index issues on ancestor elements.
  ══════════════════════════════════════════════════════════════════════════ */
  function _ensureContainer() {
    if ($container && $container.length) return;
    $container = $('<div>', {
      id   : 'popover-plugin-container',
      css  : {
        position      : 'fixed',
        top           : 0,
        left          : 0,
        width         : 0,
        height        : 0,
        zIndex        : 99999,
        pointerEvents : 'none'
      }
    }).appendTo('body');
  }

  /* ══════════════════════════════════════════════════════════════════════════
     _bindGlobalEvents()
     Click-outside, scroll, resize and keyboard handlers — registered once.
  ══════════════════════════════════════════════════════════════════════════ */
  function _bindGlobalEvents() {
    if (globalBound) return;
    globalBound = true;

    /* Close when clicking outside the active box */
    $(document).on('click.popover', function (e) {
      if (!$activeBox) return;
      if ($(e.target).closest($activeBox).length) return; // click inside box
      _close();
    });

    /* Close button inside a popover box */
    $(document).on('click.popover', '[data-popover-close]', function (e) {
      e.stopPropagation();
      _close();
    });

    /* Reposition on scroll */
    $(window).on('scroll.popover', function () {
      if ($activeBox && $activeTrig) {
        _position($activeTrig, $activeBox, activeOpts);
      }
    });

    /* Reposition on resize (debounced 60 ms) */
    $(window).on('resize.popover', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        if ($activeBox && $activeTrig) {
          _position($activeTrig, $activeBox, activeOpts);
        }
      }, 60);
    });

    /* Escape key closes */
    $(document).on('keydown.popover', function (e) {
      if (e.key === 'Escape') _close();
    });
  }

  /* ══════════════════════════════════════════════════════════════════════════
     _open($trig, opts)
     Resolves the target box, closes any open popover, positions and shows.
  ══════════════════════════════════════════════════════════════════════════ */
  function _open($trig, opts) {
    /* Resolve target box: data-popover="#id" or data-popover="selector" */
    var selector = $trig.data('popover');
    var $box = selector ? $(selector) : null;
    if (!$box || !$box.length) {
      $.error('$.popover: no box found for selector "' + selector + '"');
      return;
    }

    /* Toggle: clicking the same trigger closes it */
    if ($activeTrig && $activeTrig.is($trig)) {
      _close();
      return;
    }

    /* Close any previously open popover */
    _close();

    /* Reparent box into fixed container (idempotent) */
    _ensureContainer();
    if (!$.contains($container[0], $box[0])) {
      $container.append($box);
    }

    /* Mark trigger active */
    $trig.addClass(opts.activeClass);
    $activeBox  = $box;
    $activeTrig = $trig;
    activeOpts  = opts;

    /* Measure dimensions before revealing:
       Add visibleClass with visibility:hidden override so outerWidth/Height
       returns real values without the element being seen. */
    $box.css({ visibility: 'hidden', opacity: '0' }).addClass(opts.visibleClass);
    _position($trig, $box, opts);

    /* Single rAF tick so the browser has applied the class + position
       before we remove the override — this triggers the CSS transition. */
    requestAnimationFrame(function () {
      $box.css({ visibility: '', opacity: '' });
      if (typeof opts.onOpen === 'function') opts.onOpen($box, $trig);
    });
  }

  /* ══════════════════════════════════════════════════════════════════════════
     _close()
     Animates the active popover out, then cleans up after the transition.
  ══════════════════════════════════════════════════════════════════════════ */
  function _close() {
    if (!$activeBox) return;

    var $box  = $activeBox;
    var $trig = $activeTrig;
    var opts  = activeOpts;

    /* Trigger CSS fade + scale transition by removing the visible class */
    $box.removeClass(opts.visibleClass);

    /* After transition ends, reset position/arrow classes */
    setTimeout(function () {
      $box.removeClass('pos-top pos-bottom pos-left pos-right');
      $box.css({ left: '', top: '' });
    }, 220); // slightly longer than CSS transition duration

    $trig.removeClass(opts.activeClass);

    if (typeof opts.onClose === 'function') opts.onClose($box, $trig);

    $activeBox  = null;
    $activeTrig = null;
    activeOpts  = null;
  }

  /* ══════════════════════════════════════════════════════════════════════════
     _position($trig, $box, opts)
     Core smart-placement engine. Called on open + scroll + resize.

     Coordinate system:
       All final left/top values are VIEWPORT-relative because $container is
       position:fixed at (0,0). outerWidth/outerHeight give real pixel sizes.
  ══════════════════════════════════════════════════════════════════════════ */
  function _position($trig, $box, opts) {
    var GAP        = opts.gap;
    var EDGE_PAD   = opts.edgePad;
    var ARROW_SIZE = opts.arrowSize;

    /* 1. Measurements */
    var trigOff    = $trig.offset();
    var trigW      = $trig.outerWidth();
    var trigH      = $trig.outerHeight();
    var boxW       = $box.outerWidth();
    var boxH       = $box.outerHeight();
    var vpW        = $(window).width();
    var vpH        = $(window).height();
    var scrollTop  = $(window).scrollTop();
    var scrollLeft = $(window).scrollLeft();

    /* Trigger coords relative to viewport */
    var tvTop   = trigOff.top  - scrollTop;
    var tvLeft  = trigOff.left - scrollLeft;
    var tvBot   = vpH - tvTop - trigH;   // space below trigger
    var tvRight = vpW - tvLeft - trigW;  // space right of trigger

    /* 2. Placement decision */
    var preferred = opts.placement;
    var placement;

    var neededV = boxH + GAP + ARROW_SIZE;
    var neededH = boxW + GAP + ARROW_SIZE;

    if (preferred !== 'auto') {
      /* Use preferred but fall back if not enough room */
      var fallbacks = {
        bottom : ['bottom','top','right','left'],
        top    : ['top','bottom','right','left'],
        right  : ['right','left','bottom','top'],
        left   : ['left','right','bottom','top']
      };
      var order = fallbacks[preferred] || fallbacks.bottom;
      placement = _firstFit(order, tvTop, tvBot, tvLeft, tvRight, neededV, neededH);
    } else {
      /* Auto: prefer bottom */
      placement = _firstFit(
        ['bottom','top','right','left'],
        tvTop, tvBot, tvLeft, tvRight, neededV, neededH
      );
    }

    /* 3. Compute raw left/top (viewport-relative) */
    var left, top, arrowLeft, arrowTop;

    if (placement === 'bottom' || placement === 'top') {
      /* Centre box over trigger horizontally, then clamp */
      left = tvLeft + trigW / 2 - boxW / 2;
      left = Math.max(EDGE_PAD, Math.min(left, vpW - boxW - EDGE_PAD));

      /* Arrow points back to trigger centre */
      arrowLeft = (tvLeft + trigW / 2) - left;
      arrowLeft = Math.max(ARROW_SIZE * 2, Math.min(arrowLeft, boxW - ARROW_SIZE * 2));

      top = (placement === 'bottom')
        ? tvTop + trigH + GAP + ARROW_SIZE
        : tvTop - boxH  - GAP - ARROW_SIZE;

    } else { /* left | right */
      /* Centre box on trigger vertically, then clamp */
      top = tvTop + trigH / 2 - boxH / 2;
      top = Math.max(EDGE_PAD, Math.min(top, vpH - boxH - EDGE_PAD));

      /* Arrow points back to trigger centre */
      arrowTop = (tvTop + trigH / 2) - top;
      arrowTop = Math.max(ARROW_SIZE * 2, Math.min(arrowTop, boxH - ARROW_SIZE * 2));

      left = (placement === 'right')
        ? tvLeft + trigW + GAP + ARROW_SIZE
        : tvLeft - boxW  - GAP - ARROW_SIZE;
    }

    /* 4. Apply placement class and CSS custom properties for arrow */
    $box.removeClass('pos-top pos-bottom pos-left pos-right')
        .addClass('pos-' + placement);

    if (placement === 'bottom' || placement === 'top') {
      $box.css({ '--popover-arrow-left': arrowLeft + 'px', '--popover-arrow-top': '' });
    } else {
      $box.css({ '--popover-arrow-top': arrowTop + 'px', '--popover-arrow-left': '' });
    }

    $box.css({ left: left + 'px', top: top + 'px' });
  }

  /* ── Helper: return first placement that fits ─────────────────────────── */
  function _firstFit(order, tvTop, tvBot, tvLeft, tvRight, neededV, neededH) {
    var space = { top: tvTop, bottom: tvBot, left: tvLeft, right: tvRight };
    var needed= { top: neededV, bottom: neededV, left: neededH, right: neededH };
    for (var i = 0; i < order.length; i++) {
      if (space[order[i]] >= needed[order[i]]) return order[i];
    }
    return order[0]; // last resort
  }

  /* ══════════════════════════════════════════════════════════════════════════
     $.fn.popover  — jQuery collection plugin
     Attaches click handlers to every element in the matched set.
  ══════════════════════════════════════════════════════════════════════════ */
  $.fn.popover = function (options) {
    var opts = $.extend({}, DEFAULTS, options);

    _ensureContainer();
    _bindGlobalEvents();

    return this.each(function () {
      var $trig = $(this);

      /* Prevent double-binding */
      if ($trig.data('popover-bound')) return;
      $trig.data('popover-bound', true);

      $trig.on('click.popover', function (e) {
        e.stopPropagation();
        _open($trig, opts);
      });
    });
  };

  /* ══════════════════════════════════════════════════════════════════════════
     $.popover  — namespace for global helpers
  ══════════════════════════════════════════════════════════════════════════ */
  $.popover = {

    /**
     * Auto-initialise all [data-popover] triggers on the page (or a subset).
     * @param {Object}  [options]  — same options as $.fn.popover
     * @param {Element} [context] — root element to search within (default: document)
     */
    init: function (options, context) {
      $('[data-popover]', context || document).popover(options);
    },

    /** Programmatically close the active popover */
    close: function () { _close(); },

    /** Programmatically open by passing a trigger jQuery object */
    open: function ($trig, options) {
      var opts = $.extend({}, DEFAULTS, options);
      _ensureContainer();
      _bindGlobalEvents();
      _open($trig, opts);
    },

    /** Reposition the active popover (e.g. after dynamic content change) */
    reposition: function () {
      if ($activeBox && $activeTrig) {
        _position($activeTrig, $activeBox, activeOpts);
      }
    }
  };

}(jQuery, window, document));
