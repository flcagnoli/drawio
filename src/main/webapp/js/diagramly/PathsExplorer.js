/**
 * Full-screen paths explorer showing a read-only copy of the current diagram.
 */
function PathsExplorer(srouceGraph, editorUi) {
	this.sourceGraph = srouceGraph;
	this.editorUi = editorUi;
	this.graph = null;

	this.container = null;
	this.graphContainer = null;
	this.logWindow = null;
	this.hiddenWindows = [];

	this.maxDepth = 21;
	this.maxVisited = 2;
	this.duration = 1;
	this.speed = 2;

	this.pathMaps = null;
	this.pathArrays = null;
	this.pathLimit = 36864 // 192^2

	this.status = null;
	this.walk = null;

	this.play = null;
	this.playAt = null;
	this.playRemaining = null;
	this.playSample = 192;

	this.route = false;
	this.routeSample = 64;

	this.stat = false;

	this.setStatus = PathsExplorer.prototype.setStatus.bind(this);
	this.clearStatus = PathsExplorer.prototype.clearStatus.bind(this);

	this.walkAnimate = PathsExplorer.prototype.walkAnimate.bind(this);
	this.clearWalk = PathsExplorer.prototype.clearWalk.bind(this);

	this.playChange = PathsExplorer.prototype.playChange.bind(this);
	this.stopChange = PathsExplorer.prototype.stopChange.bind(this);

	this.graphChange = PathsExplorer.prototype.graphChange.bind(this);
	this.statChange = PathsExplorer.prototype.statChange.bind(this);
	this.routeChange = PathsExplorer.prototype.routeChange.bind(this);
	this.maxDepthChange = PathsExplorer.prototype.maxDepthChange.bind(this);
	this.maxVisitedChange = PathsExplorer.prototype.maxVisitedChange.bind(this);
	this.durationChange = PathsExplorer.prototype.durationChange.bind(this);
	this.speedChange = PathsExplorer.prototype.speedChange.bind(this);

	this.close = PathsExplorer.prototype.close.bind(this);
	this.handleKeys = PathsExplorer.prototype.handleKeys.bind(this);
	this.handleResize = PathsExplorer.prototype.handleResize.bind(this);
	this.handleWheel = PathsExplorer.prototype.handleWheel.bind(this);
	this.openDialog = PathsExplorer.prototype.openDialog.bind(this);
};

/**
 * Colors
*/
PathsExplorer.prototype.playColor = '#ef4444';
PathsExplorer.prototype.playColorTotal = '#e49090';
PathsExplorer.prototype.playColorSample = '#e49090';

PathsExplorer.prototype.statLabelColorVisit = '#edc3c3';
PathsExplorer.prototype.statLabelColorCycle = '#ee7979';
PathsExplorer.prototype.statLabelColorMaxDepth = '#f64f4f';
PathsExplorer.prototype.statLabelColorMaxVisited = '#ff0000';
PathsExplorer.prototype.statLabelColorShortest = '#90e4ba';
PathsExplorer.prototype.statLabelColorLongest = '#e49090';
PathsExplorer.prototype.statLabelColorMissingEdge = '#ff0000';
PathsExplorer.prototype.statLabelColorMissingNode = '#ff0000';

/**
 * Labels
 */
PathsExplorer.prototype.walkButtonLabel = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="160 -198.44 352.1 806.54" height="16" fill="currentColor"><path d="M320 144C350.9 144 376 118.9 376 88C376 57.1 350.9 32 320 32C289.1 32 264 57.1 264 88C264 118.9 289.1 144 320 144zM233.4 291.9L256 269.3L256 338.6C256 366.6 268.2 393.3 289.5 411.5L360.9 472.7C366.8 477.8 370.7 484.8 371.8 492.5L384.4 580.6C386.9 598.1 403.1 610.3 420.6 607.8C438.1 605.3 450.3 589.1 447.8 571.6L435.2 483.5C431.9 460.4 420.3 439.4 402.6 424.2L368.1 394.6L368.1 279.4L371.9 284.1C390.1 306.9 417.7 320.1 446.9 320.1L480.1 320.1C497.8 320.1 512.1 305.8 512.1 288.1C512.1 270.4 497.8 256.1 480.1 256.1L446.9 256.1C437.2 256.1 428 251.7 421.9 244.1L404 221.7C381 192.9 346.1 176.1 309.2 176.1C277 176.1 246.1 188.9 223.4 211.7L188.1 246.6C170.1 264.6 160 289 160 314.5L160 352C160 369.7 174.3 384 192 384C209.7 384 224 369.7 224 352L224 314.5C224 306 227.4 297.9 233.4 291.9zM245.8 471.3C244.3 476.5 241.5 481.3 237.7 485.1L169.4 553.4C156.9 565.9 156.9 586.2 169.4 598.7C181.9 611.2 202.2 611.2 214.7 598.7L283 530.4C294.5 518.9 302.9 504.6 307.4 488.9L309.6 481.3L263.6 441.9C261.1 439.7 258.6 437.5 256.2 435.1L245.8 471.3z"></path></svg>';
PathsExplorer.prototype.playButtonLabel = '\u25b6';
PathsExplorer.prototype.pauseButtonLabel = '\u23f8';
PathsExplorer.prototype.stopButtonLabel = '\u23f9';
PathsExplorer.prototype.closeButtonLabel = '\u2715';

PathsExplorer.prototype.edgeNumberLabel = '#';
PathsExplorer.prototype.nodeNumberLabel = '#';

PathsExplorer.prototype.zoomInLabel = '+';
PathsExplorer.prototype.zoomOutLabel = '\u2212';
PathsExplorer.prototype.zoomResetLabel = '\u2302';

PathsExplorer.prototype.pathVisitLabel = '#';
PathsExplorer.prototype.pathSampleLabel = 's\u0304'
PathsExplorer.prototype.pathLimitLabel = '\u2265';

PathsExplorer.prototype.statVisitLabel = '#';
PathsExplorer.prototype.statCycleLabel = '\ud83d\uddd8';
PathsExplorer.prototype.statMaxDepthsLabel = '\u2715';
PathsExplorer.prototype.statMaxVisitedLabel = '\u2297';

/**
 * Detect graph pan and zoom
 */
PathsExplorer.prototype.graphChange = function () {
	if (!this.hasSvgElement()) {
		return;
	}
	const svgElement = this.getSvgElement();

	// Removes play and route on pan, stats are not afected
	this.removePlayPathArrays(svgElement);
	this.removeRoutePathArrays(svgElement);
	this.linkPathArrays(svgElement);

	if (this.isRoute()) {
		// Show routes lazy loading
		this.showRoutePathArrays(svgElement,
			this.getPathArrays(
				this.getPathMaps(svgElement, this.graph),
				this.maxDepth,
				this.maxVisited,
				this.pathLimit,
				this.routeSample,
				this.playSample,
				this.duration,
				this.speed)
		);
	}
}

/**
 * Pay animations, needs binding
 */
PathsExplorer.prototype.playChange = function () {
	if (!this.hasSvgElement()) {
		return;
	}
	const svgElement = this.getSvgElement();

	if (this.walk !== null) {
		this.removePlayPathArrays(svgElement);
		this.removeRoutePathArrays(svgElement);
		this.removeStatPathMaps(svgElement);
		this.removePathArrays();
		this.clearWalk();
	}

	// Pause un-pause
	if ((this.play !== null || this.playAt !== null || this.playRemaining !== null) && (this.pathArrays !== null)) {
		if (!svgElement.animationsPaused()) {
			svgElement.pauseAnimations();

			// Play timer pause
			if (this.play !== null) {
				clearTimeout(this.play);
			}
			this.playRemaining = this.playRemaining - Math.ceil(performance.now() - this.playAt);
			document.getElementById('pePlayLabel').innerHTML = this.playButtonLabel;

			this.setStatus(this.getPlayStatus('Paused', this.pathArrays, this.playSample, this.pathLimit, Math.round(this.playRemaining / 1000)));
		} else {
			svgElement.unpauseAnimations();

			// Play timer remaining
			if (this.play !== null) {
				clearTimeout(this.play);
				this.play = null;
			}
			this.play = setTimeout(() => {
				this.play = null;
				this.playAt = null;
				this.playRemaining = null;
				document.getElementById('pePlayLabel').innerHTML = this.playButtonLabel;
			}, this.playRemaining);
			this.playAt = performance.now();
			document.getElementById('pePlayLabel').innerHTML = this.pauseButtonLabel;

			this.setStatus(
				this.getPlayStatus('Playing', this.pathArrays, this.playSample, this.pathLimit, Math.round(this.playRemaining / 1000)),
				Math.round(this.playRemaining / 1000),
				this.getPlayStatus('Play ended', this.pathArrays, this.playSample, this.pathLimit, this.getPlayMaxDuration(this.pathArrays, this.duration, this.speed)));
		}
		return;
	}

	// Animate lazy loading
	const animate =
		this.animatePlayPathArrays(
			svgElement,
			this.getPathArrays(
				this.getPathMaps(svgElement, this.graph),
				this.maxDepth,
				this.maxVisited,
				this.pathLimit,
				this.routeSample,
				this.playSample,
				this.duration,
				this.speed),
			this.playSample,
			this.duration,
			this.speed
		);

	if (animate) {
		if (this.pathArrays !== null) {
			// Force routes on first play
			this.showRoutePathArrays(svgElement, this.pathArrays);
			this.setRoute(true);

			// Force stats on firstplay
			this.showStatPathMaps(svgElement, this.pathArrays);
			this.setStat(true);
		}
	}

	if (this.pathArrays !== null) {
		this.setStatus(
			this.getPlayStatus('Playing', this.pathArrays, this.playSample, this.pathLimit, this.getPlayMaxDuration(this.pathArrays, this.duration, this.speed)),
			this.getPlayMaxDuration(this.pathArrays, this.duration, this.speed),
			this.getPlayStatus('Play ended', this.pathArrays, this.playSample, this.pathLimit, this.getPlayMaxDuration(this.pathArrays, this.duration, this.speed)));

		// Play timer start
		this.play = setTimeout(() => {
			this.play = null;
			this.playAt = null;
			this.playRemaining = null;
			document.getElementById('pePlayLabel').innerHTML = this.playButtonLabel;
		}, Math.round(this.getPlayMaxDuration(this.pathArrays, this.duration, this.speed) * 1000));
		this.playAt = performance.now();
		this.playRemaining = Math.round(this.getPlayMaxDuration(this.pathArrays, this.duration, this.speed) * 1000);
		document.getElementById('pePlayLabel').innerHTML = this.pauseButtonLabel;
	} else {
		this.setStatus('Nothing to play');
	}
};

/**
 * Play status 
 */
PathsExplorer.prototype.getPlayMaxDuration = function (pathArrays, duration, speed) {
	return pathArrays.play.maxDuration + Math.max(Math.round(duration / speed * 1000), 1) / 1000;
}

/**
 * Play status 
 */
PathsExplorer.prototype.getPlayStatus = function (label, pathArrays, playSample, pathLimit, duration) {
	const playLegends = this.getPlayLegends(pathArrays, playSample, pathLimit, duration);

	const playStatus = [];
	for (let index = 0; index < playLegends.length; index++) {
		const legend = playLegends[index];
		playStatus.push(legend.status);
	}

	// Duration tail
	playStatus.push(
		'paths (' + Math.round(duration) + 's)');

	return label + ' ' + playStatus.join('&nbsp;');
};

/**
 * Play status 
 */
PathsExplorer.prototype.getPlayLegends = function (pathArrays, playSample, pathLimit) {

	const total = pathArrays.paths.length;

	const playLegends = [];

	// Sample play
	if (total > playSample) {
		playLegends.push({
			'status': '<span style="color: ' + this.playColorSample + ';">' + this.pathSampleLabel + playSample + '</span>',
			'symbol': this.pathSampleLabel,
			'count': playSample,
			'label': (playSample > 1 ? 'sampled paths' : 'sampled path'),
			'color': this.playColorSample
		});

		playLegends.push({ status: 'of', symbol: null, count: null, color: null });
	}
	// Total
	if (total >= pathLimit) {
		playLegends.push({
			'status': '<span style="color: ' + this.playColorTotal + ';">' + this.pathLimitLabel + total + '</span>',
			'symbol': this.pathLimitLabel,
			'count': total,
			'label': (total > 1 ? 'limited paths' : 'limited path'),
			'color': this.playColorTotal
		});

	} else {
		playLegends.push({
			'status': '<span style="color: ' + this.playColorTotal + ';">' + this.pathVisitLabel + total + '</span>',
			'symbol': this.pathVisitLabel,
			'count': total,
			'label': (total > 1 ? 'paths' : 'path'),
			'color': this.playColorTotal
		});
	}


	return playLegends;
}

/**
 * Stop play
 */
PathsExplorer.prototype.stopChange = function () {
	if (!this.hasSvgElement()) {
		return;
	}
	const svgElement = this.getSvgElement();

	if (this.play !== null) {
		clearTimeout(this.play);
	}
	this.play = null;
	this.playAt = null;
	this.playRemaining = null;
	document.getElementById('pePlayLabel').innerHTML = this.playButtonLabel;

	if (this.pathArrays.play !== null) {
		// Unpause animations if paused, end animations by setting current time to max duration plus set hidden delay
		if (svgElement.animationsPaused()) {
			svgElement.unpauseAnimations();
		}
		svgElement.setCurrentTime(this.getPlayMaxDuration(this.pathArrays, this.duration, this.speed));
		this.setStatus(this.getPlayStatus('Stop', this.pathArrays, this.playSample, this.pathLimit, this.getPlayMaxDuration(this.pathArrays, this.duration, this.speed)));
	} else {
		this.setStatus('Nothing to stop');
	}
}

/**
 * Blink walk button
 */
PathsExplorer.prototype.walkAnimate = function () {
	if (this.walk !== null) { // Already animated
		return null;
	}

	const keyframe = [
		{ opacity: 1 },
		{ opacity: 0.3 }, // Lightest point
		{ opacity: 1 }
	];
	const options = {
		duration: 1500, // 1.5 seconds per cycle
		iterations: Infinity,
		easing: 'ease-in-out'
	};

	const playLabel = document.getElementById('pePlayLabel');
	const statCheckboxLabel = document.getElementById('peStatCheckboxLabel');
	const routeCheckboxLabel = document.getElementById('peRouteCheckboxLabel');

	this.walk = [];
	this.walk.push(playLabel.animate(keyframe, options));
	this.walk.push(statCheckboxLabel.animate(keyframe, options));
	this.walk.push(routeCheckboxLabel.animate(keyframe, options));

}

/**
 * Cancel walk animate
 */
PathsExplorer.prototype.clearWalk = function () {
	if (this.walk !== null) {
		for (var index = 0; index < this.walk.length; index++) {
			const animate = this.walk[index];
			animate.cancel();
		}
		this.walk = null;
	}
}

/**
 * Toggle rotues
 */
PathsExplorer.prototype.routeChange = function (checked) {
	if (!this.hasSvgElement()) {
		return;
	}
	const svgElement = this.getSvgElement();

	if (this.walk !== null) {
		this.removePlayPathArrays(svgElement);
		this.removeRoutePathArrays(svgElement);
		this.removeStatPathMaps(svgElement);
		this.removePathArrays();
		this.clearWalk();

		// Keep stat if selected
		if (this.isStat()) {
			this.showStatPathMaps(svgElement,
				this.getPathArrays(
					this.getPathMaps(svgElement, this.graph),
					this.maxDepth,
					this.maxVisited,
					this.pathLimit,
					this.routeSample,
					this.playSample,
					this.duration,
					this.speed)
			);
		}
	}

	if (!checked) {
		this.hideRoutePathArrays(svgElement);
		this.setStatus('Routes hidden', 3);
		this.route = false;
		return;
	}

	// Show routes lazy loading
	this.showRoutePathArrays(svgElement,
		this.getPathArrays(
			this.getPathMaps(svgElement, this.graph),
			this.maxDepth,
			this.maxVisited,
			this.pathLimit,
			this.routeSample,
			this.playSample,
			this.duration,
			this.speed)
	);
	if (this.pathArrays !== null) {
		this.setStatus(this.getRouteStatus('Routes', this.pathArrays, this.routeSample));
	}
	this.route = true;
};

/**
 * Set max depth
 */
PathsExplorer.prototype.setMaxDepth = function (value) {
	const maxDepthInput = document.getElementById('peMaxDepthInput');
	maxDepthInput.value = value;
	this.maxDepth = value;
};


/**
 * Set max visited
 */
PathsExplorer.prototype.setMaxVisited = function (value) {
	const maxVisitedInput = document.getElementById('peMaxVisitedInput');
	maxVisitedInput.value = value;
	this.maxVisited = value;
};

/**
 * Set route
 */
PathsExplorer.prototype.setRoute = function (value) {
	const routeCheckbox = document.getElementById('peRouteCheckbox');
	routeCheckbox.checked = value;
	this.route = value;
};

/**
 * Is route
 */
PathsExplorer.prototype.isRoute = function () {
	return this.route;
};

/**
 * Toggle stats
 */
PathsExplorer.prototype.statChange = function (checked) {
	if (!this.hasSvgElement()) {
		return;
	}
	const svgElement = this.getSvgElement();

	if (this.walk !== null) {
		this.removePlayPathArrays(svgElement);
		this.removeRoutePathArrays(svgElement);
		this.removeStatPathMaps(svgElement);
		this.removePathArrays();
		this.clearWalk();

		// Kepp route if selected
		if (this.isRoute()) {
			this.showRoutePathArrays(svgElement,
				this.getPathArrays(
					this.getPathMaps(svgElement, this.graph),
					this.maxDepth,
					this.maxVisited,
					this.pathLimit,
					this.routeSample,
					this.playSample,
					this.duration,
					this.speed)
			);
		}
	}

	if (!checked) {
		this.hideStatPathMaps(svgElement);
		this.setStatus('Stats hidden', 3);
		this.stat = false;
		return;
	}

	// Show stats lazy loading
	this.showStatPathMaps(svgElement,
		this.getPathArrays(
			this.getPathMaps(svgElement, this.graph),
			this.maxDepth,
			this.maxVisited,
			this.pathLimit,
			this.routeSample,
			this.playSample,
			this.duration,
			this.speed)
	);
	if (this.pathArrays !== null) {
		this.setStatus(this.getStatStatus('Stats', this.pathArrays));
	}
	this.stat = true;
};

/**
 * Set stats
 */
PathsExplorer.prototype.setStat = function (value) {
	const statCheckbox = document.getElementById('peStatCheckbox');
	statCheckbox.checked = value;
	this.stat = value;
};

/**
 * Is stats
 */
PathsExplorer.prototype.isStat = function () {
	return this.stat;
};

/**
 * Change max depths
 */
PathsExplorer.prototype.maxDepthChange = function (value) {
	this.setStatus('Max depts changed to ' + value, 3);
	this.maxDepth = value;
	this.walkAnimate();
};

/**
 * Change max visited
 */
PathsExplorer.prototype.maxVisitedChange = function (value) {
	this.setStatus('Max visited changed to ' + value, 3);
	this.maxVisited = value;
	this.walkAnimate();
};

/**
 * Change duration
 */
PathsExplorer.prototype.durationChange = function (value) {
	this.setStatus('Duration changed to ' + value, 3);
	this.duration = value;
	this.walkAnimate();
};

/**
 * Change speed
 */
PathsExplorer.prototype.speedChange = function (value) {
	this.setStatus('Speed changed to ' + value, 3);
	this.speed = value;
	this.walkAnimate();
};


/**
 * Add a button to the toolbar, using a encoded SVG image, 
 * similar src\main\webapp\js\grapheditor\Editor.js images
 * 
 * <svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960" width="24px" fill="#000000">
 *    <path d="M240-760L760-480L240-200Z" />
 * </svg>
 */
PathsExplorer.prototype.addToolbarButton = function (toolbar) {
	const toolbarImage = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIGhlaWdodD0iMjRweCIgdmlld0JveD0iMCAtOTYwIDk2MCA5NjAiIHdpZHRoPSIyNHB4IiBmaWxsPSIjMDAwMDAwIj48cGF0aCBkPSJNMjQwLTc2MEw3NjAtNDgwTDI0MC0yMDBaIiAvPjwvc3ZnPg==';
	var pathsButton = toolbar.editorUi.addButton(toolbarImage, mxResources.get('paths'), mxUtils.bind(toolbar, function () {
		new PathsExplorer(toolbar.editorUi.editor.graph, toolbar.editorUi).openDialog();
	}), toolbar.container);
	pathsButton.setAttribute('data-min-width', toolbar.minWidth - 120);
};

/**
 * Opens a full-screen modal dialog and renders a read-only copy 
 * of the current editor graph inside it. Needs binding because it
 * use `this`. Dependes on external `mxUtils`, `mxResources` and 
 * `mxCodec`
 */
PathsExplorer.prototype.openDialog = function () {

	// Hide editor windows
	if (this.editorUi != null) {
		const windows = [];
		if (this.editorUi.actions != null) {
			windows.push(
				this.editorUi.actions.textOutlineWindow,
				this.editorUi.actions.layersWindow,
				this.editorUi.actions.outlineWindow
			);
		}
		if (this.editorUi.menus != null) {
			windows.push(this.editorUi.menus.tagsWindow);
		}

		for (let i = 0; i < windows.length; i++) {
			const windowAction = windows[i];
			if (windowAction != null && windowAction.window != null && windowAction.window.isVisible()) {
				this.hiddenWindows.push(windowAction.window);
				windowAction.window.setVisible(false);
			}
		}
	}

	// The main container include the graph contaner, actions, parameters, zoom, legends and a log window 
	this.container = this.createContainer(this.sourceGraph);

	// The graph container is where the SVG will be rendered
	this.graphContainer = this.createGraphContainer();
	this.container.appendChild(this.graphContainer);

	// Play, stop and close actions
	const actions = this.createActions(this.playChange, this.stopChange, this.close);
	this.container.appendChild(actions);

	// Stats, routes, max depth, max visited, duration and speed
	const parameters = this.createParameters(this.statChange, this.routeChange, this.maxDepthChange, this.maxVisitedChange, this.durationChange, this.speedChange);
	this.container.appendChild(parameters);

	// Zoom in, out and reset buttons
	const tools = this.createZoom();
	this.container.appendChild(tools);

	// Legends will be generated on walk
	const legends = this.createLegends();
	this.container.appendChild(legends);

	// Event to handle keyword, resize and wheel events
	window.addEventListener('keydown', this.handleKeys, true);
	window.addEventListener('resize', this.handleResize);
	this.graphContainer.addEventListener('wheel', this.handleWheel, { passive: false });

	// Con the source graph in the graph container
	this.graph = this.createGraph(this.graphContainer, this.sourceGraph);

	// Log window
	this.createLogWindow();

	// Light walk
	this.lightWalkPathMaps(this.createPathMaps(this.graph), this.pathLimit);
};

/**
 * Creates the main container
 */
PathsExplorer.prototype.createContainer = function (sourceGraph) {
	const zIndex = parseInt(mxUtils.getCurrentStyle(this.sourceGraph.container).zIndex);

	const container = document.createElement('div');
	container.style.position = 'fixed';
	container.style.left = '0px';
	container.style.top = '0px';
	container.style.width = '100%';
	container.style.height = '100%';
	container.style.overflow = 'hidden';
	container.style.touchAction = 'none';
	container.style.zIndex = (isNaN(zIndex)) ? 999 : Math.max(999, zIndex + 2);
	container.style.userSelect = 'none';
	container.style.fontFamily = 'Helvetica, Arial, sans-serif';
	container.style.color = (Editor.isDarkMode()) ? '#e6e6e6' : '#333333';
	container.style.backgroundColor = (Graph.isSafeCssColor(this.sourceGraph.background)) ?
		sourceGraph.background : Editor.getDefaultPageBackgroundColor();
	container.setAttribute('role', 'dialog');
	container.setAttribute('aria-modal', 'true');
	container.setAttribute('aria-label', mxResources.get('paths'));
	container.setAttribute('tabindex', '-1');
	container.style.outline = 'none';
	container.style.outlineOffset = '-2px';
	container.focus({ preventScroll: true });
	document.body.appendChild(container);

	return container
};

/**
 * Creates the graph container
 */
PathsExplorer.prototype.createGraphContainer = function () {
	const graphContainer = document.createElement('div');
	graphContainer.style.position = 'absolute';
	graphContainer.style.left = '0px';
	graphContainer.style.top = '0px';
	graphContainer.style.width = '100%';
	graphContainer.style.height = '100%';
	graphContainer.style.overflow = 'hidden';

	return graphContainer;
};

/**
 * Creates the actions top right
 */
PathsExplorer.prototype.createActions = function (play, stop, close) {
	const actions = document.createElement('div');
	actions.style.position = 'absolute';
	actions.style.right = '14px';
	actions.style.top = '12px';
	actions.style.display = 'flex';
	actions.style.gap = '6px';
	actions.style.zIndex = 1;

	const status = this.createStatus(mxResources.get('status'));
	actions.appendChild(status);

	const playButton = this.createButton('pePlay', this.playButtonLabel, mxResources.get('play'), play);
	actions.appendChild(playButton);

	const stopButton = this.createButton('peStop', this.stopButtonLabel, mxResources.get('stop'), stop);
	actions.appendChild(stopButton);

	const closeButton = this.createButton('peClose', this.closeButtonLabel, mxResources.get('close'), close);
	actions.appendChild(closeButton);

	return actions;
};

/**
 * Creates parameters
 */
PathsExplorer.prototype.createParameters = function (statChange, routeChange, maxDepthChange, maxVisitedChange, durationChange, speedChange) {
	const content = document.createElement('div');
	content.classList.add('geFormatContent');
	content.style.position = 'absolute';
	content.style.right = '6px';
	content.style.top = '48px';

	const section = this.createSection('Parameters');
	content.appendChild(section);

	const checkBoxEntry = this.createEntry('Checkbox');
	this.createCheckbox(checkBoxEntry, 'peStatCheckbox', 'Stats', statChange);
	this.createCheckbox(checkBoxEntry, 'peRouteCheckbox', 'Routes', routeChange);
	section.appendChild(checkBoxEntry);

	const maxDepthEntry = this.createEntry("Max depth per path");
	this.createInputIntStepper(maxDepthEntry, 'peMaxDepthInput', 'Max depth', maxDepthChange, this.maxDepth, 1, 999);
	section.appendChild(maxDepthEntry);

	const maxVistedEntry = this.createEntry('Max visited per node');
	this.createInputIntStepper(maxVistedEntry, 'peMaxVisitedInput', 'Max visited', maxVisitedChange, this.maxVisited, 1, 32);
	section.appendChild(maxVistedEntry);

	const durationEntry = this.createEntry('Duration');
	this.createInputIntStepper(durationEntry, 'peDurationInput', 'Duration', durationChange, this.duration, 1, 99, 's');
	section.appendChild(durationEntry);

	const speedEntry = this.createEntry('Speed');
	this.createInputIntStepper(speedEntry, 'peDurationInput', 'Speed', speedChange, this.speed, 1, 200, 'x');
	section.appendChild(speedEntry);

	return content;
};

/**
 * Creates an section for entries
 */
PathsExplorer.prototype.createSection = function (label) {
	const section = document.createElement('div');
	section.classList.add('geFormatSection');
	section.setAttribute('title', mxResources.get(label));
	section.setAttribute('aria-label', mxResources.get(label));
	return section;
}

/**
 * Creates an entry for inputs
 */
PathsExplorer.prototype.createEntry = function (label) {
	const entry = document.createElement('div');
	entry.classList.add('geFormatEntry');
	entry.setAttribute('title', mxResources.get(label));
	entry.setAttribute('aria-label', mxResources.get(label));
	return entry;
}

/**
 * Create a checkbox in an entry
 */
PathsExplorer.prototype.createCheckbox = function (entry, id, name, change) {
	const input = document.createElement('input');
	input.id = id;
	input.type = 'checkbox';
	input.style.fontSize = '12px';
	input.style.margin = '0 4px 0 0';
	entry.appendChild(input);

	mxEvent.addListener(input, 'change', function (event) {
		change(event.target.checked);
		mxEvent.consume(event);
	});

	const label = document.createElement('span');
	label.id = id + 'Label';
	label.innerHTML = mxResources.get(name);
	label.style.fontSize = '12px';
	label.style.color = '#a0a0a0';
	label.style.margin = '0 4px 0 0';
	entry.appendChild(label);

	return input;
};

/**
 * Create a input stepper in an entry
 */
PathsExplorer.prototype.createInputIntStepper = function (entry, id, name, change, init, min, max, sufix) {
	const label = document.createElement('div');
	label.id = id + 'Label';
	label.innerHTML = mxResources.get(name);
	label.style.fontSize = '12px';
	label.style.width = '74px';
	label.style.color = '#a0a0a0';
	entry.appendChild(label);

	const input = document.createElement('input');
	input.id = id;
	input.type = 'text';
	input.style.fontSize = '12px';
	input.style.width = '30px';
	input.style.height = '20px';
	input.value = sufix != null ? String(init) + sufix : init; // add sufix if not null or undefined
	entry.appendChild(input);

	mxEvent.addListener(input, 'input', function (event) {
		var value = parseInt(event.target.value.replace(/\D/g, ''));
		if (isNaN(value) || value > max) {
			value = max;
		}
		if (value < min) {
			value = min;
		}
		event.target.value = sufix != null ? String(value) + sufix : value; // add sufix if not null or undefined
		change(value);
		mxEvent.consume(event);
	});

	const stepper = document.createElement('div');
	stepper.classList.add('geBtnStepper');
	entry.appendChild(stepper);

	const stepperUp = document.createElement('div');
	stepperUp.style.height = '9px';
	stepperUp.style.width = '10px';
	stepperUp.style.backgroundImage = 'url("data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIGhlaWdodD0iMjRweCIgdmlld0JveD0iMCAtOTYwIDk2MCA5NjAiIHdpZHRoPSIyNHB4IiBmaWxsPSIjMDAwMDAwIj48cGF0aCBkPSJtMjgwLTQwMCAyMDAtMjAwIDIwMCAyMDBIMjgwWiIvPjwvc3ZnPg==")';
	stepper.appendChild(stepperUp);

	mxEvent.addListener(stepperUp, 'click', function (event) {
		var value = parseInt(input.value.replace(/\D/g, ''));
		if (isNaN(value) || value > max) {
			value = max;
			input.value = sufix != null ? String(value) + sufix : value; // add sufix if not null or undefined
			change(value);
		}
		if (value < max) {
			value = value + 1;
			input.value = sufix != null ? String(value) + sufix : value; // add sufix if not null or undefined
			change(value);
		}
		mxEvent.consume(event);
	});

	const stepperDown = document.createElement('div');
	stepperDown.style.height = '9px';
	stepperDown.style.width = '10px';
	stepperDown.style.backgroundImage = 'url("data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIGhlaWdodD0iMjRweCIgdmlld0JveD0iMCAtOTYwIDk2MCA5NjAiIHdpZHRoPSIyNHB4IiBmaWxsPSIjMDAwMDAwIj48cGF0aCBkPSJNNDgwLTM2MCAyODAtNTYwaDQwMEw0ODAtMzYwWiIvPjwvc3ZnPg==")';
	stepper.appendChild(stepperDown);

	mxEvent.addListener(stepperDown, 'click', function (event) {
		var value = parseInt(input.value.replace(/\D/g, ''));
		if (isNaN(value) || value < min) {
			value = min;
			input.value = sufix != null ? String(value) + sufix : value; // add sufix if not null or undefined
			change(value);
		}
		if (value > min) {
			value = value - 1;
			input.value = sufix != null ? String(value) + sufix : value; // add sufix if not null or undefined
			change(value);
		}
		mxEvent.consume(event);
	});

	return input
};

/**
 * Creates the zoom and reset tools bottom right
 */
PathsExplorer.prototype.createZoom = function () {
	const zoom = document.createElement('div');
	zoom.style.position = 'absolute';
	zoom.style.right = '14px';
	zoom.style.bottom = '14px';
	zoom.style.display = 'flex';
	zoom.style.flexDirection = 'column';
	zoom.style.gap = '6px';
	zoom.style.zIndex = 1;

	zoom.appendChild(this.createButton('peZoomIn', this.zoomInLabel, mxResources.get('zoomIn'),
		mxUtils.bind(this, function () {
			this.zoomBy(1.2);
		})));
	zoom.appendChild(this.createButton('peZoomOut', this.zoomOutLabel, mxResources.get('zoomOut'),
		mxUtils.bind(this, function () {
			this.zoomBy(1 / 1.2);
		})));
	zoom.appendChild(this.createButton('peReset', this.zoomResetLabel, mxResources.get('reset'),
		mxUtils.bind(this, function () {
			this.resetView();
		})));

	return zoom;
};

/**
 * Creates the legend bottom left
 */
PathsExplorer.prototype.createLegends = function () {
	const legendsElement = document.createElement('div');
	legendsElement.id = 'peLegends';
	legendsElement.style.position = 'absolute';
	legendsElement.style.left = '4px';
	legendsElement.style.bottom = '4px';
	legendsElement.style.display = 'flex';
	legendsElement.style.flexDirection = 'column';
	legendsElement.style.gap = '4px';
	legendsElement.style.padding = '5px 6px';
	legendsElement.style.borderRadius = '10px';
	legendsElement.style.fontSize = '12px';
	legendsElement.style.lineHeight = '1.3';
	legendsElement.style.color = 'inherit';
	legendsElement.style.backdropFilter = 'blur(6px)';
	legendsElement.style.pointerEvents = 'none';
	legendsElement.style.zIndex = 1;

	return legendsElement;
};

/**
 * Update legends
 */
PathsExplorer.prototype.updateLegends = function (legends) {
	const legendsElement = document.getElementById('peLegends');
	if (!legendsElement) {
		return;
	}

	var legendWidth = 0;
	for (const legend of legends) {
		const countLength = String(legend.count).length;
		if (countLength > legendWidth) {
			legendWidth = countLength;
		}
	}

	legendsElement.replaceChildren();
	for (var index = 0; index < legends.length; index++) {
		if (legends[index].symbol === null) {
			continue;
		}

		const rowElement = document.createElement('div');
		rowElement.style.display = 'flex';
		rowElement.style.alignItems = 'left';
		rowElement.style.gap = '4px';

		const legendElement = document.createElement('span');
		legendElement.style.display = 'inline-block';
		legendElement.style.width = ((legendWidth + 1) * 8) + 'px';
		legendElement.style.textAlign = 'left';
		legendElement.style.color = legends[index].color;
		legendElement.innerHTML = legends[index].symbol + legends[index].count;

		const labelElement = document.createElement('span');
		labelElement.innerHTML = legends[index].label;

		rowElement.appendChild(legendElement);
		rowElement.appendChild(labelElement);
		legendsElement.appendChild(rowElement);
	}

};


/**
 * Creates and render a clone of the source graph in the container
 */
PathsExplorer.prototype.createGraph = function (graphContainer, sourceGraph) {
	const graph = new Graph(graphContainer, null, null, sourceGraph.getStylesheet());
	graph.resetViewOnRootChange = false;
	graph.foldingEnabled = false;
	graph.gridEnabled = false;
	graph.autoScroll = false;
	graph.pageVisible = false;
	graph.setTooltips(false);
	graph.setConnectable(false);
	graph.setPanning(true);
	graph.panningHandler.ignoreCell = true;
	graph.panningHandler.useLeftButtonForPanning = true;
	graph.setEnabled(false);
	graph.getFoldingImage = function () { return null; };
	graph.click = function () { }; // TODO: evalute click to show stats
	graph.dblClick = function () { };
	graph.getLinkForCell = function () { return null; };
	graph.background = sourceGraph.background;
	graph.backgroundImage = sourceGraph.backgroundImage;
	graph.shadowVisible = sourceGraph.shadowVisible;
	graph.mathEnabled = sourceGraph.mathEnabled;
	graph.adaptiveColors = sourceGraph.adaptiveColors;
	graph.enableFlowAnimation = sourceGraph.enableFlowAnimation;
	graph.shapeBackgroundColor = sourceGraph.shapeBackgroundColor;
	graph.shapeForegroundColor = sourceGraph.shapeForegroundColor;
	graph.hiddenTags = (sourceGraph.hiddenTags) ? sourceGraph.hiddenTags.slice() : [];
	graph.setMeasureScale(sourceGraph.measureScale);

	const cellRenderer = graph.cellRenderer;
	const initializeShape = cellRenderer.initializeShape;
	cellRenderer.initializeShape = function (state) {
		initializeShape.apply(this, arguments);
		const shape = state.shape;
		if (state && state.cell && state.cell.id &&
			shape && shape.node) {
			shape.node.setAttribute('data-cell-id', state.cell.id);
		}
	};
	const initializeLabel = cellRenderer.initializeLabel;
	cellRenderer.initializeLabel = function (state, shape) {
		initializeLabel.apply(this, arguments);
		if (state && state.cell && state.cell.id &&
			shape && shape.node) {
			shape.node.setAttribute('data-cell-id', state.cell.id + '-label');
		}
	};

	const xmlDocument = mxUtils.createXmlDocument();
	const node = new mxCodec(xmlDocument).encode(sourceGraph.getModel());
	xmlDocument.appendChild(node);
	new mxCodec(xmlDocument).decode(node, graph.getModel());
	graph.view.validate();

	// Fit and center
	this.graph = graph;
	this.resetView();

	graph.view.addListener(mxEvent.TRANSLATE, this.graphChange);
	graph.view.addListener(mxEvent.SCALE, this.graphChange);
	graph.view.addListener(mxEvent.SCALE_AND_TRANSLATE, this.graphChange);
	mxEvent.addListener(graphContainer, 'scroll', this.graphChange);

	return graph;
};

/**
 * Fits and centers the graph in the container.
 */
PathsExplorer.prototype.resetView = function () {
	if (this.graph == null) {
		return;
	}
	const bounds = this.graph.getGraphBounds();
	if (bounds.width > 0 && bounds.height > 0) {
		this.graph.maxFitScale = 1;
		this.graph.fit(40);
		this.graph.maxFitScale = null;
		this.graph.center(true, true);
	}
	else {
		this.graph.view.scaleAndTranslate(1, 0, 0);
	}
};

/**
 * Zooms by the given factor around the given point (or center of the container).
 */
PathsExplorer.prototype.zoomBy = function (factor, cx, cy) {
	if (this.graph == null || this.container == null) {
		return;
	}
	const view = this.graph.view;
	const s = view.scale;
	const s1 = Math.min(8, Math.max(0.05, s * factor));
	const w = (cx != null) ? cx : this.container.clientWidth / 2;
	const h = (cy != null) ? cy : this.container.clientHeight / 2;
	const px = w / s - view.translate.x;
	const py = h / s - view.translate.y;
	view.scaleAndTranslate(s1, w / s1 - px, h / s1 - py);
};

/**
 * Keeps the Log window within the visible viewport on resize / browser zoom.
 */
PathsExplorer.prototype.handleResize = function () {
	if (this.logWindow == null || !this.logWindow.isVisible()) {
		return;
	}
	const div = this.logWindow.div;
	const maxX = Math.max(0, window.innerWidth - div.offsetWidth - 64);
	const maxY = Math.max(0, window.innerHeight - div.offsetHeight - 14);
	const x = Math.max(0, Math.min(this.logWindow.getX(), maxX));
	const y = Math.max(0, Math.min(this.logWindow.getY(), maxY));
	this.logWindow.setLocation(x, y);
};

/**
 * Handles mouse wheel events to zoom around the cursor, matching the main editor.
 */
PathsExplorer.prototype.handleWheel = function (event) {
	if (this.graph == null || this.graphContainer == null || event.deltaY === 0) {
		return;
	}

	let factor = this.graph.zoomFactor || 1.2;

	if (event.ctrlKey && Math.abs(event.deltaY) < 40 &&
		Math.round(event.deltaY) != event.deltaY) {
		factor = 1 + (Math.abs(event.deltaY) / 20) * (factor - 1);
	}

	const rect = this.graphContainer.getBoundingClientRect();
	const cx = event.clientX - rect.left;
	const cy = event.clientY - rect.top;

	this.zoomBy((event.deltaY < 0) ? factor : 1 / factor, cx, cy);
	mxEvent.consume(event);
};

/**
 * Creates the floating Log window, similar to TextOutlineWindow.
 */
PathsExplorer.prototype.createLogWindow = function () {
	if (this.logWindow != null) {
		this.logWindow.setVisible(!this.logWindow.isVisible());
		return;
	}

	const div = document.createElement('div');
	div.className = 'geTextOutline';

	const tree = document.createElement('ul');
	tree.setAttribute('role', 'tree');
	tree.setAttribute('aria-label', 'Walk report');
	tree.setAttribute('tabindex', '-1');
	div.appendChild(tree);

	const empty = document.createElement('div');
	empty.className = 'geTextOutlineEmpty';
	mxUtils.write(empty, mxResources.get('noShapes'));
	div.appendChild(empty);

	if (this.graph != null) {
		const graph = this.graph;
		const model = graph.getModel();

		const addText = function (parent, className, text) {
			const span = document.createElement('span');
			span.className = className;
			mxUtils.write(span, text);
			parent.appendChild(span);
		};

		const getRow = function (cell, source) {
			if (model.isLayer(cell)) {
				return { name: graph.getLayerName(cell), kind: mxResources.get('layer') };
			}
			const label = graph.getPlainLabel(cell, graph.maxDescriptionLabelLength);
			if (model.isEdge(cell) && source) {
				return {
					name: graph.getCellName(graph.getTerminalForDescription(cell, false)),
					kind: label,
					arrow: true
				};
			}
			if (model.isEdge(cell)) {
				return {
					name: (label.length > 0) ? label : graph.getCellTypeName(cell),
					kind: mxResources.get('connectorFromTo', [
						graph.getCellName(graph.getTerminalForDescription(cell, true)),
						graph.getCellName(graph.getTerminalForDescription(cell, false))
					])
				};
			}
			const type = graph.getCellTypeName(cell);
			return (label.length > 0) ? { name: label, kind: type } : { name: type, kind: '' };
		};

		const createItem = function (cell, text, level, source) {
			const li = document.createElement('li');
			li.setAttribute('role', 'treeitem');
			li.setAttribute('tabindex', '-1');
			li.setAttribute('aria-label', text);
			li.cell = cell;

			if (model.isLayer(cell)) {
				li.className = 'geTextOutlineLayer';
			}

			const row = document.createElement('div');
			row.className = 'geTextOutlineItem';
			row.style.paddingLeft = (2 + level * 18) + 'px';
			row.setAttribute('aria-hidden', 'true');
			row.setAttribute('title', text);

			const toggle = document.createElement('span');
			toggle.className = 'geTextOutlineToggle';
			row.appendChild(toggle);

			const parts = getRow(cell, source);
			if (parts.arrow) {
				addText(row, 'geTextOutlineArrow', '\u2192');
			}
			addText(row, 'geTextOutlineName', parts.name);
			if (parts.kind.length > 0) {
				addText(row, 'geTextOutlineKind', parts.kind);
			}

			li.appendChild(row);
			return li;
		};

		const addItems = function (nodes, ul, level) {
			for (let i = 0; i < nodes.length; i++) {
				const li = createItem(nodes[i].cell,
					graph.getTextOutlineDescription(nodes[i].cell), level, nodes[i].source);
				ul.appendChild(li);

				if (nodes[i].children.length > 0) {
					const group = document.createElement('ul');
					group.setAttribute('role', 'group');
					addItems(nodes[i].children, group, level + 1);

					const chevron = document.createElement('img');
					chevron.className = 'geAdaptiveAsset';
					chevron.setAttribute('src', Editor.expandMoreImage);
					li.firstChild.firstChild.appendChild(chevron);
					li.appendChild(group);
					li.setAttribute('aria-expanded', 'true');

					mxEvent.addListener(li.firstChild.firstChild, 'click', function (event) {
						const expanded = li.getAttribute('aria-expanded') === 'true';
						li.setAttribute('aria-expanded', expanded ? 'false' : 'true');
						group.style.display = expanded ? 'none' : '';
						chevron.style.transform = expanded ? 'rotate(-90deg)' : '';
						mxEvent.consume(event);
					});
				}
			}
		};

		const outline = graph.getTextOutline(1000);
		addItems(outline.nodes, tree, 0);
		empty.style.display = (outline.nodes.length === 0) ? 'block' : 'none';
	}

	const w = 280;
	const h = 360;
	const x = Math.max(0, window.innerWidth - w - 64);
	const y = Math.max(0, window.innerHeight - h - 14);

	const logWindow = new mxWindow('Walk report', div, x, y, w, h, true, true);
	logWindow.div.style.position = 'fixed';
	logWindow.minimumSize = new mxRectangle(0, 0, 180, 120);
	logWindow.destroyOnClose = false;
	logWindow.setMaximizable(false);
	logWindow.setResizable(true);
	logWindow.setClosable(true);

	if (this.container != null) {
		const zIndex = parseInt(this.container.style.zIndex);
		if (!isNaN(zIndex)) {
			logWindow.div.style.zIndex = zIndex + 1;
		}
	}

	this.logWindow = logWindow;
	logWindow.setVisible(true);
	logWindow.toggleMinimized();

	const minX = Math.max(0, window.innerWidth - logWindow.div.offsetWidth - 64);
	const minY = Math.max(0, window.innerHeight - logWindow.div.offsetHeight - 14);
	logWindow.setLocation(minX, minY);

	logWindow.addListener(mxEvent.NORMALIZE, mxUtils.bind(this, function () {
		this.handleResize();
	}));
};

/**
 * Handles the keys for the buttons in the given overlay: Tab and Shift+Tab
 * move the focus to the next or previous button and keep it in the overlay,
 * Enter and Space click the focused button. Returns true if the given
 * event was handled. 
 * 
 * Needs binding because it use `this.container` and `this.close`. Depends
 * on external `mxUtils` and `mxEvent`
 */
PathsExplorer.prototype.handleKeys = function (event) {
	const active = document.activeElement;

	if (!mxEvent.isControlDown(event) && !mxEvent.isMetaDown(event)) {
		if (event.keyCode == 27 /* Escape */) {
			this.close();
			mxEvent.consume(event);
			return true;
		} else if (event.keyCode == 9 && !mxEvent.isControlDown(event) &&
			!mxEvent.isMetaDown(event) && !mxEvent.isAltDown(event)) {

			const buttons = [];
			const buttonElements = this.container.getElementsByTagName('button');
			for (var index = 0; index < buttonElements.length; index++) {
				if (!buttonElements[index].disabled && buttonElements[index].getClientRects().length > 0 &&
					mxUtils.getCurrentStyle(buttonElements[index]).visibility !== 'hidden') {
					buttons.push(buttonElements[index]);
				}
			}

			if (buttons.length > 0) {
				const n = buttons.length;
				const i = mxUtils.indexOf(buttons, active);
				const back = mxEvent.isShiftDown(event);
				buttons[(i < 0) ? ((back) ? n - 1 : 0) :
					(i + ((back) ? n - 1 : 1)) % n].focus();
			}
			mxEvent.consume(event);
			return true;
		}
		else if ((event.keyCode == 13 || event.keyCode == 32) && active &&
			active.nodeName == 'BUTTON' && this.container.contains(active)) {
			active.click();
			mxEvent.consume(event);
			return true;
		}
	}

	return false;
};

/**
 * Close the dialog. Needs binding because it use `this.graph.destroy`
 * and `this.container.parentNode.removeChild(this.container);`
 */
PathsExplorer.prototype.close = function () {

	// Removes event listeners
	window.removeEventListener('keydown', this.handleKeys, true);
	window.removeEventListener('resize', this.handleResize);
	if (this.graphContainer !== null) {
		this.graphContainer.removeEventListener('wheel', this.handleWheel);
	}

	// Destroy the log window
	if (this.logWindow !== null) {
		this.logWindow.destroy();
		this.logWindow = null;
	}

	// Clear play timeout
	if (this.play !== null) {
		clearTimeout(this.play);
		this.play = null;
	}

	// Clear status timeout
	if (this.status !== null) {
		clearTimeout(this.status);
		this.status = null;
	}

	// Cancel walk animations
	if (this.walk !== null) {
		for (var index = 0; index < this.walk.length; index++) {
			const animate = this.walk[index];
			animate.cancel();
		}
		this.walk = null;
	}

	// Destroy the cloned graph
	if (this.graph !== null) {
		this.graph.destroy();
	}

	// Remove the container
	if (this.container !== null) {
		this.container.remove();
	}

	// Restore any original floating windows that were visible
	for (let i = 0; i < this.hiddenWindows.length; i++) {
		this.hiddenWindows[i].setVisible(true);
	}

	this.hiddenWindows = [];
};


/**
 * Get the SVG element
 */
PathsExplorer.prototype.getSvgElement = function () {
	if (this.graphContainer === null) {
		return null;
	}
	const svgElement = this.graphContainer.querySelector('svg');
	if (svgElement !== null) {
		return svgElement;
	}
	return null;
}

/**
 * Creates a round button with the given text or node, title and handler,
 * also used for the controls of presentation mode. The title is the name of
 * the button for assistive technologies. Depends on `mxUtils` and `mxEvent`
 */
PathsExplorer.prototype.createButton = function (id, text, title, click) {
	const button = document.createElement('button');
	button.id = id;
	button.setAttribute('type', 'button');
	button.style.width = '36px';
	button.style.height = '36px';
	button.style.margin = '0';
	button.style.padding = '0';
	button.style.display = 'flex';
	button.style.alignItems = 'center';
	button.style.justifyContent = 'center';
	button.style.borderRadius = '10px';
	button.style.fontFamily = 'inherit';
	button.style.fontSize = '14px';
	button.style.color = 'inherit';
	button.style.cursor = 'pointer';
	button.style.backgroundColor = 'rgba(127, 127, 127, 0.12)';
	button.style.border = '1px solid rgba(127, 127, 127, 0.3)';
	button.style.backdropFilter = 'blur(6px)';
	button.style.outlineOffset = '2px';
	button.setAttribute('title', title);
	button.setAttribute('aria-label', title);

	const label = document.createElement('span');
	label.id = id + 'Label';
	label.setAttribute('aria-hidden', 'true');
	label.innerHTML = text;
	button.appendChild(label);

	// Outline for keyboard focus only
	mxEvent.addListener(button, 'focus', function () {
		button.style.outline = (button.matches === null || button.matches(':focus-visible')) ?
			'2px solid #1a73e8' : 'none';
	});

	mxEvent.addListener(button, 'blur', function () {
		button.style.outline = '';
	});

	mxEvent.addListener(button, 'click', function (event) {
		click(event);
		mxEvent.consume(event);
	});

	// Keeps the gestures of the diagram behind the button from starting. The
	// default action is kept: a consumed touchstart suppresses the click in
	// iOS, where mxClient.IS_POINTER is false and touch events are used.
	mxEvent.addGestureListeners(button, function (event) {
		event.stopPropagation();
	});

	// No double tap zoom for quick taps
	button.style.touchAction = 'manipulation';

	return button;
};

/**
 * Returns true if the user prefers reduced motion.
 */
PathsExplorer.prototype.isReducedMotion = function () {
	return window.matchMedia && window.matchMedia(
		'(prefers-reduced-motion: reduce)').matches;
};

/**
 * Has SVG element
 */
PathsExplorer.prototype.hasSvgElement = function () {
	if (this.graphContainer === null) {
		return false;
	}
	const svgElement = this.graphContainer.querySelector('svg');
	if (svgElement !== null) {
		return true;
	}
	return false;
}

/**
 * Get root element of SVG
 */
PathsExplorer.prototype.getRootElement = function (svgElement) {
	var rootElement = svgElement.querySelector('svg>g');
	if (!rootElement) {
		rootElement = svgElement;
	}
	return rootElement;
}

/**
 * Clear the status message, needs binding because of `this.statusTiemoutId`
 */
PathsExplorer.prototype.clearStatus = function () {
	const statusMessage = document.getElementById('#peStatusMessage');
	if (!statusMessage) {
		return null;
	}

	if (this.status !== null) {
		clearTimeout(this.status);
		this.status = null;
	}

	statusMessage.textContent = '';
	return null;
};

/**
 * Set the status message, return null no status message, needs binding because of 
 * `this.statusTiemoutId`
 */
PathsExplorer.prototype.setStatus = function (message, timeout, timeoutMessage) {
	const statusMessage = document.getElementById('peStatusMessage');
	if (!statusMessage) {
		return null;
	}

	if (this.status !== null) {
		clearTimeout(this.status);
		this.status = null;
	}

	statusMessage.innerHTML = message ? message : '';

	if (timeout && timeout > 0) {
		this.status = setTimeout(() => {
			statusMessage.innerHTML = timeoutMessage ? timeoutMessage : '';
			this.status = null;
		}, Math.round(timeout * 1000));
	}

	return message;
};

/**
 * Creates status container similar to button.
 */
PathsExplorer.prototype.createStatus = function (title) {
	const status = document.createElement('div');
	status.classList.add('geStatus');
	// statusContainer.style.width = '36px';
	status.style.height = '36px';
	status.style.margin = '0';
	status.style.padding = '0';
	status.style.display = 'flex';
	status.style.alignItems = 'left';
	status.style.justifyContent = 'left';
	status.style.borderRadius = '10px';
	status.style.fontFamily = 'inherit';
	status.style.fontSize = '12px';
	status.setAttribute('title', title);
	status.setAttribute('aria-label', title);

	const statusMessage = document.createElement('div');
	statusMessage.id = 'peStatusMessage';
	status.appendChild(statusMessage);

	return status;
};

/**
 * Extract labels for values, process placeholders
 * if possible, and strip HTML  
*/
PathsExplorer.prototype.getLabelValue = function (value) {
	if (!value) {
		return null;
	}
	if (typeof value === 'string') {
		if (value.trim().length > 0) {
			return this.fastStripHtml(value);
		}
		return null;
	} else if (typeof value === 'object') {
		if (value.attributes && value.attributes.label && value.attributes.label.textContent &&
			value.attributes.label.textContent.length > 0) {
			var label = value.attributes.label.textContent;
			for (var index = 0; index < value.attributes.length; index++) {
				const attribute = value.attributes[index];
				if (attribute.textContent && attribute.textContent.length > 0 && attribute.name
					&& attribute.name.length > 0) {
					label = label.replaceAll('%' + attribute.name + '%', attribute.textContent);
				}
			}
			return this.fastStripHtml(label);
		}
	}
	return null;
};

/**
 * Fast strip HTML tags for labels, also non-breaking space entities
 * and placeholders 
*/
PathsExplorer.prototype.fastStripHtml = function (html) {
	if (html && html.length && html.length > 0) {
		return html
			.replace(/<[^>]*>/g, ' ')        // strip HTML tags
			.replace(/&nbsp;|&#160;/gi, ' ') // replace non-breaking space entities
			.replace(/%[^%]*%/g, ' ')        // placeholders
			.replace(/\s+/g, ' ')            // collapse repeated whitespace
			.trim();
	}

	return null;
};

/**
 * Get path maps lazy
 */
PathsExplorer.prototype.getPathMaps = function (svgElement, graph) {
	if (this.pathMaps === null) {
		this.pathMaps = this.createPathMaps(graph);
		this.linkPathsMaps(svgElement, this.pathMaps);
		console.debug(this.pathMaps);
	}
	return this.pathMaps;
};

/**
 * Create graph maps for node and edges form a graph model
 */
PathsExplorer.prototype.createPathMaps = function (graph) {
	const mxCellMap = new Map();
	const edgeMap = new Map();
	const nodeMap = new Map();

	var edgeIndex = 0;
	const mxCells = graph.getModel().getCells();
	for (var index = 0; index < mxCells.length; index++) {
		const mxCell = mxCells[index];


		if (mxCell.isEdge()) {
			const label = this.getLabelValue(mxCell.getValue());
			const source = mxCell.source ? mxCell.source.getId() : null;
			const target = mxCell.target ? mxCell.target.getId() : null;

			const edge = this.createEdge(mxCell.getId(), label, mxCell.getStyle(), edgeIndex, source, target);
			edgeMap.set(edge.id, edge);
			edgeIndex++;
		} else if (mxCell.isVertex()) {
			mxCellMap.set(mxCell.id, mxCell);
		} else {
			// TODO: collect other cells
		}
	}

	for (const [id, mxCell] of mxCellMap) {
		if (mxCell.getParent() && mxCell.getValue()) {
			const edge = edgeMap.get(mxCell.getParent().getId());
			if (edge) {
				edge.label = this.getLabelValue(mxCell.getValue());
			}
		}
	}

	var nodeIndex = 0;
	for (const [id, edge] of edgeMap) {
		var edgeLabel = null;
		if (edge.source) {
			const mxCell = mxCellMap.get(edge.source);
			if (mxCell) {
				var node = nodeMap.get(mxCell.getId());
				if (!node) {
					const labelValue = this.getLabelValue(mxCell.getValue());
					const label = labelValue ? labelValue : this.nodeNumberLabel + String(nodeIndex);
					node = this.createNode(mxCell.getId(), label, mxCell.getStyle(), nodeIndex);
					nodeMap.set(node.id, node);
					nodeIndex++;
				}
				node.sources.push(edge);
				if (node.end) {
					node.end = false;
				}
				edgeLabel = node.label;
			}
		}
		if (edge.target) {
			const mxCell = mxCellMap.get(edge.target);
			if (mxCell) {
				var node = nodeMap.get(mxCell.getId());
				if (!node) {
					const labelValue = this.getLabelValue(mxCell.getValue());
					const label = labelValue ? labelValue : this.nodeNumberLabel + String(nodeIndex);
					node = this.createNode(mxCell.getId(), label, mxCell.getStyle(), nodeIndex);
					nodeMap.set(node.id, node);
					nodeIndex++;
				}
				node.targets.push(edge);
				if (node.start) {
					node.start = false;
				}
				edgeLabel = (edgeLabel ? edgeLabel : '?') + ' > ' + node.label;
			}
		}
		if (!edge.label && edgeLabel) {
			edge.label = '(' + edgeLabel + ')';
		}
	}

	return { nodeMap, edgeMap };
};

/**
 * Create graph edge.
 */
PathsExplorer.prototype.createEdge = function (id, label, style, order, source, target, path = null) {
	return {
		'id': id,
		'label': label,
		'style': style,
		'order': order,
		'source': source,
		'target': target,
		'path': path
	};
};

/**
 * Create graph node.
 */
PathsExplorer.prototype.createNode = function (id, label, style, order, path = null, maxVisits = null, duration = null) {
	return {
		'id': id,
		'label': label,
		'style': style,
		'order': order,
		'path': path,
		'maxVisits': maxVisits,
		'duration': duration,
		'start': true,
		'end': true,
		'sources': [],
		'targets': []
	};
};

/**
 * Get path arrays lazy
 */
PathsExplorer.prototype.getPathArrays = function (pathMaps, maxDepth, maxVisited, pathLimit, routeSample, playSample, duration, speed) {
	if (this.pathArrays === null) {
		const timing = performance.now();
		this.pathArrays = this.walkPathMaps(pathMaps, maxDepth, maxVisited, pathLimit);

		this.createCountMaps(this.pathMaps, this.pathArrays);
		this.createStatPathMaps(this.pathArrays);
		this.createRoutePathArrays(this.pathMaps, this.pathArrays, routeSample);
		this.createPlayPathArrays(this.pathArrays, playSample, duration, speed);

		const playLegends = this.getPlayLegends(this.pathArrays, playSample, pathLimit);
		const statLegends = this.getStatLegends(this.pathArrays);
		const routeLegneds = this.getRouteLegends(this.pathArrays, routeSample);
		const legends = [...playLegends, ...statLegends, ...routeLegneds];

		this.updateLegends(legends);

		console.debug(this.pathArrays);
		console.warn('walk ' + Math.round(performance.now() - timing) + 'ms');
	}
	return this.pathArrays;
};


/**
 * Light walk path maps to get optimal depth and visited
 */
PathsExplorer.prototype.lightWalkPathMaps = function (pathMaps, pathLimit) {

	const timing = performance.now();

	// Grpah fase 0 start
	var startNodes = 0;
	var endNodes = 0;
	for (const [id, node] of pathMaps.nodeMap) {
		if (node.start) {
			startNodes++;
		}
		if (node.end) {
			endNodes++;
		}
	}
	if (startNodes === 0) {
		console.error('Graph fase 0: no start node');
		return false;
	} else if (startNodes > 1) {
		console.warn('Grpah fase 0: with ' + startNodes + ' start nodes');
	}
	if (endNodes === 0) {
		console.error('Grpah fase 0: no end node');
		return false;
	} else if (endNodes > 1) {
		console.warn('Grpah fase 0: with ' + endNodes + ' end nodes');
	}

	// No cycle fase 1 start
	var reachEnd = false;
	var limitDepth = pathMaps.nodeMap.size + 2;
	var depth = 2;
	var visited = 1;
	for (var index = depth; index < limitDepth; index++) {
		const pathArrays = this.walkPathMaps(pathMaps, index, visited, pathLimit);

		if (pathArrays.paths.length > 0) {
			reachEnd = true;
			depth = index;

			this.createCountMaps(pathMaps, pathArrays);
			if (pathArrays.missings.nodeSet.size === 0) {
				missingNodes = false;
				// console.debug(pathArrays);
				console.debug('No cycle fase 1: reach end with depth ' + depth + ' with no missing nodes, light walk ' + Math.round(performance.now() - timing) + 'ms');
			
				this.setMaxDepth(depth);
				this.setMaxVisited(visited); 
				this.setStatus('Ready to play', 3);
				return true;
			} else {
				// console.warn(pathArrays);
				console.warn('No cycle fase 1: reach end with depth ' + depth + ' with missing nodes');
			}
			break;
		} else {
			console.warn('No cycle fase 1: dont reach end with depth ' + depth);
			// console.warn(pathArrays);
		}
	}

	if (reachEnd) {
		// No cycle fase 2 start
		depth++;
		for (var index = depth; index < limitDepth; index++) {
			const pathArrays = this.walkPathMaps(pathMaps, index, visited, pathLimit);

			if (pathArrays.paths.length > 0) {

				this.createCountMaps(pathMaps, pathArrays);
				if (pathArrays.missings.nodeSet.size === 0) {
					depth = index;
					// console.debug(pathArrays);
					console.debug('No cycle fase 2: reach end with depth ' + depth + ' with no missing nodes, light walk ' + Math.round(performance.now() - timing) + 'ms');
					
					this.setMaxDepth(depth);
					this.setMaxVisited(visited); 
					this.setStatus('Ready to play', 3);
					return true;
				} else {
					// console.warn(pathArrays);
					console.warn('No cycle fase 2: reach end with depth ' + depth + ' with missing nodes');
				}
			} else {
				// console.warn(pathArrays);
				console.warn('No cycle fase 2: dont reach end with depth ' + depth);
			}
		}
	}

	// Cycle fase 3 start
	visited++;
	// TODO: implement cycle fase 3
	console.warn('Cycle fase 3: dont reach end with depth ' + depth + ' and visited 2');

	// Limit fase 4 start
	// TODO: implmement limit fase 4
	console.warn('Limit fase 4: dont reach end with depth ' + depth + ' and visited 2, light walk ' + Math.round(performance.now() - timing) + 'ms');

	this.setStatus('Try play', 3);
	return false;
}

/**
 * Create path arrays
 */
PathsExplorer.prototype.walkPathMaps = function (pathMaps, maxDepth, maxVisited, pathlimit) {
	if (pathMaps === null) {
		return null;
	}

	const pathArrays = [];
	const maxDepthArrays = [];
	const maxVisitedArrays = [];
	var limited = 0;

	// Walk from start nodes unitl end nodes
	for (const [key, node] of pathMaps.nodeMap) {
		if (node.start) {
			walkNode(node, new Map(), 1, [{ 'node': node, 'edge': null, 'visit': 1 }]);
		}
	}

	/**
	 * Walk node to load path arrays, with limit, max depth and max visited 
	 */
	function walkNode(node, visited, depth, pathArray) {
		if (node.end) {
			pathArrays.push([...pathArray]);
			return;
		}

		if (pathArrays.length >= pathlimit) {
			limited++;
			return;
		}

		if (depth >= maxDepth) {
			maxDepthArrays.push({ 'node': node, 'depth': depth }); // 'path': [...pathArray]
			return;
		}

		const shuffleSources = shuffle(node.sources);
		for (const edge of shuffleSources) {
			if (edge.target === null) {
				continue;
			}
			const target = pathMaps.nodeMap.get(edge.target);

			var visit = visited.get(target.id);
			if (visit) {
				if (visit >= maxVisited) {
					maxVisitedArrays.push({ 'node': target, 'visit': visit }); // 'path': [...pathArray]
					continue;
				}
				visit++;
			} else {
				visit = 1;
			}
			visited.set(target.id, visit);
			pathArray.push({ 'node': target, 'edge': edge, 'visit': visit });

			walkNode(target, visited, depth + 1, pathArray);

			pathArray.splice(-1);
			visited.delete(target.id);
		}

		return;
	};

	/**
	 * Fisher–Yates shuffle
	 */
	function shuffle(array) {
		const copy = [...array];
		for (var i = copy.length - 1; i > 0; i--) {
			const j = Math.floor(Math.random() * (i + 1));
			[copy[i], copy[j]] = [copy[j], copy[i]];
		}
		return copy;
	};

	return { 'paths': pathArrays, 'maxDepth': maxDepthArrays, 'maxVisited': maxVisitedArrays, 'limited': limited };
};

/**
 * Count edge and node maps, also missing sets, after walk
 */
PathsExplorer.prototype.createCountMaps = function (pathMaps, pathArrays) {

	// Count maps
	const countEdgeMap = new Map();
	const countNodeMap = new Map();
	for (var index = 0; index < pathArrays.paths.length; index++) {
		const pathArray = pathArrays.paths[index];

		for (var pathIndex = 0; pathIndex < pathArray.length; pathIndex++) {
			const edge = pathArray[pathIndex].edge;
			if (edge !== null) {
				const count = countEdgeMap.get(edge.id);
				if (count === undefined) {
					countEdgeMap.set(edge.id, 1);
				} else {
					countEdgeMap.set(edge.id, count + 1);
				}
			}

			const node = pathArray[pathIndex].node;
			if (node !== null) {
				const count = countNodeMap.get(node.id);
				if (count === undefined) {
					countNodeMap.set(node.id, 1);
				} else {
					countNodeMap.set(node.id, count + 1);
				}
			}
		}
	}

	// Missing edges, without visit count
	const missingEdgeSet = new Set();
	for (const [id, edge] of pathMaps.edgeMap) {
		const count = countEdgeMap.get(id);
		if (count === undefined) {
			missingEdgeSet.add(id);
		}
	}

	// Missing nodes, without visit count
	const missingNodeSet = new Set();
	for (const [id, edge] of pathMaps.nodeMap) {
		const count = countNodeMap.get(id);
		if (count === undefined) {
			missingNodeSet.add(id);
		}
	}

	pathArrays.counts = {
		'edgeMap': countEdgeMap,
		'nodeMap': countNodeMap
	};

	pathArrays.missings = {
		'edgeSet': missingEdgeSet,
		'nodeSet': missingNodeSet
	};

}

/**
 * Remove path arrays
 */
PathsExplorer.prototype.removePathArrays = function (svgElement) {
	this.pathArrays = null;
};

/**
 * Link path arrays
 */
PathsExplorer.prototype.linkPathArrays = function (svgElement) {
	if (this.pathMaps !== null) {
		this.linkPathsMaps(svgElement, this.pathMaps);
	}
	if (this.pathArrays !== null) {
		this.createStatPathMaps(this.pathArrays);
		this.createRoutePathArrays(this.pathMaps, this.pathArrays, this.routeSample);
		this.createPlayPathArrays(this.pathArrays, this.playSample, this.duration, this.speed);
	}
};

/**
 * Create play path arrays
 */
PathsExplorer.prototype.createPlayPathArrays = function (pathArrays, playSample, duration, speed) {

	// Sample evenly
	const samplePathsArrays = this.samplePathArrays(pathArrays.paths, playSample);

	var maxDuration = 0;
	const playPathArray = [];
	for (var index = 0; index < samplePathsArrays.length; index++) {
		const pathArray = samplePathsArrays[index];

		var first = true;
		const linearPathArray = [];
		var linearDuration = 0;
		for (var pathIndex = 0; pathIndex < pathArray.length; pathIndex++) {

			const edge = pathArray[pathIndex].edge;
			if (edge !== null && edge.path !== null) {
				const path = edge.path;
				if (first) {
					linearPathArray.push(path);
					first = false;
				} else {
					linearPathArray.push(path.replace(/^M/, 'L'));
				}
				linearDuration += duration;
			}

			const node = pathArray[pathIndex].node;
			if (node !== null && node.path !== null) {
				const path = node.path;
				if (first) {
					linearPathArray.push(path);
					first = false;
				} else {
					linearPathArray.push(path.replace(/^M/, 'L'));
				}
				linearDuration += duration;
			}
		}
		linearDuration = Math.max(Math.round(linearDuration / speed), 1);
		if (linearDuration > maxDuration) {
			maxDuration = linearDuration;
		}

		const linearPath = linearPathArray.join('');
		const linearLength = linearPathArray.length;
		playPathArray.push({ 'path': linearPath, 'length': linearLength, 'duration': linearDuration });
	}

	// Sort by length
	const sortedPathArray = playPathArray.sort((a, b) => a.length - b.length);

	pathArrays.play = {
		'paths': sortedPathArray,
		'maxDuration': maxDuration
	};

	return { 'paths': sortedPathArray, 'maxDuration': maxDuration };
};

/**
 * Link path maps to SVG paths
 */
PathsExplorer.prototype.linkPathsMaps = function (svgElement, pathMaps) {
	if (pathMaps === null) {
		return;
	}

	for (const [id, node] of pathMaps.nodeMap) {

		const nodeElement = svgElement.querySelector('g[data-cell-id="' + node.id + '"]');
		if (nodeElement !== null) {
			const path = this.getNodePath(svgElement, nodeElement);
			if (path !== null) {
				node.path = path;
			}
		}
	}

	for (const [id, edge] of pathMaps.edgeMap) {
		const pathElements = svgElement.querySelectorAll('g[data-cell-id="' + id + '"]>path');
		const pathElement = pathElements.length > 2 ? pathElements[1] : pathElements[0];
		if (pathElement !== null) {
			const path = pathElement.getAttribute('d');
			if (path !== null) {
				edge.path = path;
			}
		}
	}
};

/**
 * Get the path for a SVG node elements
*/
PathsExplorer.prototype.getNodePath = function (svgElement, nodeElement) {
	if (nodeElement === null) {
		console.warn('null node element');
		return null;
	}

	const bbox = nodeElement.getBBox();
	const point = svgElement.createSVGPoint();
	point.x = bbox.x + bbox.width / 2;
	point.y = bbox.y + bbox.height / 2;

	const ctm = nodeElement.getCTM();
	const absolute = point.matrixTransform(ctm);
	const path = 'M ' + absolute.x + ' ' + (absolute.y);

	return path;
};

/**
 * Remove play paths animations and arrays
 */
PathsExplorer.prototype.removePlayPathArrays = function (svgElement) {
	var rootElement = this.getRootElement(svgElement);

	var playGeometryElement = rootElement.querySelector('#pePlayGeometry');
	if (playGeometryElement !== null) {
		playGeometryElement.remove();
	}

	if (this.play !== null) {
		clearTimeout(this.play);
		this.setStatus('Pan or zoom stop play', 3);
	} else {
		this.clearStatus();
	}
	this.play = null;
	this.playAt = null;
	this.playRemaining = null;
	document.getElementById('pePlayLabel').innerHTML = this.playButtonLabel;

}

/**
 * Toggle play path arrays by adding circles with animations
 */
PathsExplorer.prototype.animatePlayPathArrays = function (svgElement, pathArrays, playSample, duration, speed) {
	var rootElement = this.getRootElement(svgElement);

	var playGeometryElement = rootElement.querySelector('#pePlayGeometry');
	if (!playGeometryElement) {
		playGeometryElement = document.createElementNS('http://www.w3.org/2000/svg', 'g');
		playGeometryElement.id = 'pePlayGeometry';
		playGeometryElement.classList.add('pePlayGeometry');
		rootElement.appendChild(playGeometryElement);
	} else {
		svgElement.setCurrentTime(0);
		return false;
	}

	const defsElement = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
	for (var index = 0; index < pathArrays.play.paths.length; index++) {
		const path = pathArrays.play.paths[index].path;

		const pathElement = document.createElementNS('http://www.w3.org/2000/svg', 'path');
		pathElement.setAttribute('id', 'pePlay' + index + 'Path');
		pathElement.setAttribute('d', path);
		defsElement.appendChild(pathElement);
	}
	playGeometryElement.appendChild(defsElement);

	const playGeometryElements = [];
	for (var index = 0; index < pathArrays.play.paths.length; index++) {
		const motionDuration = pathArrays.play.paths[index].duration;
		// const duration = index < durations.length ? durations[index] : durations[durations.length];

		const playGeometryElement = document.createElementNS('http://www.w3.org/2000/svg', 'g');
		playGeometryElement.id = 'pePlay' + index;
		playGeometryElement.classList.add('pePlay');
		playGeometryElements.push(playGeometryElement);

		const circleElement = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
		circleElement.setAttribute('x', '0');
		circleElement.setAttribute('y', '0');
		circleElement.setAttribute('r', '5');
		circleElement.setAttribute('fill', this.playColor);
		playGeometryElement.appendChild(circleElement);

		const textElement = document.createElementNS('http://www.w3.org/2000/svg', 'text');
		textElement.setAttribute('x', '0');
		textElement.setAttribute('y', '0');
		textElement.setAttribute('fill', '#ffffff');
		textElement.setAttribute('font-size', '6px');
		textElement.setAttribute('text-anchor', 'middle');
		textElement.setAttribute('dominant-baseline', 'central');
		textElement.textContent = String(index + 1);
		playGeometryElement.appendChild(textElement);

		const animateMotionElement = document.createElementNS('http://www.w3.org/2000/svg', 'animateMotion');
		animateMotionElement.setAttribute('id', 'pePlay' + index + 'Motion');
		animateMotionElement.setAttribute('dur', motionDuration + 's');
		animateMotionElement.setAttribute('repeatCount', '1');
		animateMotionElement.setAttribute('fill', 'freeze');
		animateMotionElement.setAttribute('rotate', '0');
		playGeometryElement.appendChild(animateMotionElement);

		const mpathElement = document.createElementNS('http://www.w3.org/2000/svg', 'mpath');
		mpathElement.setAttribute('href', '#pePlay' + index + 'Path');
		animateMotionElement.appendChild(mpathElement);

		const setDuration = Math.max(Math.round(duration / speed * 1000), 1);
		const setElement = document.createElementNS('http://www.w3.org/2000/svg', 'set');
		setElement.setAttribute('attributeName', 'visibility');
		setElement.setAttribute('to', 'hidden');
		setElement.setAttribute('begin', 'pePlay' + index + 'Motion.end+' + setDuration + 'ms');
		playGeometryElement.appendChild(setElement);
	}

	// Reset animations and add all childs at once for syncronization
	svgElement.setCurrentTime(0);
	for (var index = 0; index < playGeometryElements.length; index++) {
		playGeometryElement.appendChild(playGeometryElements[index]);
	}

	return true;
};

/**
 * Sample evenly, pinning first (shortest)
 */
PathsExplorer.prototype.samplePathArrays = function (pathArrays, sample) {
	const n = pathArrays.length;
	const k = Math.min(sample, n);
	if (k <= 0) return [];
	if (k === 1) return [pathArrays[0]];
	if (k === n) return pathArrays;

	const step = (n - 1) / (k - 1);
	return Array.from({ length: k }, (_, i) => pathArrays[Math.round(i * step)]);
};

/**
 * Create a edge counts, missing edges, shortest and longest route edge paths
*/
PathsExplorer.prototype.createRoutePathArrays = function (pathMaps, pathArrays, routeSample) {

	// Shortest and longests arrays of edges
	var shortestArrays = [];
	var shortestLength = 0;

	var longestArrays = [];
	var longestLength = 0;

	const edgeArrays = this.getEdgeArrays(pathArrays);
	if (edgeArrays.length > 0) {

		shortestArrays = [edgeArrays[0]];
		shortestLength = edgeArrays[0].length;

		longestArrays = [edgeArrays[0]];
		longestLength = edgeArrays[0].length;

		for (var index = 1; index < edgeArrays.length; index++) {
			const edgeArray = edgeArrays[index];

			if (edgeArray.length < shortestLength) {
				shortestArrays = [edgeArray];
				shortestLength = edgeArray.length;
			} else if (edgeArray.length == shortestLength) {
				shortestArrays.push(edgeArray);
			}

			if (edgeArray.length > longestLength) {
				longestArrays = [edgeArray];
				longestLength = edgeArray.length
			} else if (edgeArray.length == longestLength) {
				longestArrays.push(edgeArray);
			}
		}
	}

	// Shortest and longest unique path array
	const shortestArray = [];
	const shortestSampleArrays = this.samplePathArrays(shortestArrays, routeSample);
	for (var index = 0; index < shortestSampleArrays.length; index++) {
		const uniqueArray = this.uniqueArray(shortestSampleArrays[index]);
		shortestArray.push(uniqueArray);
	}

	const longestArray = [];
	const longestSampleArrays = this.samplePathArrays(longestArrays, routeSample);
	for (var index = 0; index < longestSampleArrays.length; index++) {
		const uniqueArray = this.uniqueArray(longestSampleArrays[index]);
		longestArray.push(uniqueArray);
	}

	const countMap = pathArrays.counts.edgeMap;
	const missingSet = pathArrays.missings.edgeSet;

	pathArrays.routes = {
		'counts': countMap,
		'missings': missingSet,
		'shortests': shortestArray,
		'longests': longestArray
	}

};

/**
 * Get edge arrays, exclude first null
*/
PathsExplorer.prototype.getEdgeArrays = function (pathArrays) {
	const edgeArrays = [];
	for (var index = 0; index < pathArrays.paths.length; index++) {
		const pathArray = pathArrays.paths[index];

		const edgeArray = [];
		for (var pathIndex = 0; pathIndex < pathArray.length; pathIndex++) {
			const edge = pathArray[pathIndex].edge;
			if (edge !== null) {
				edgeArray.push(edge);
			}
		}
		edgeArrays.push(edgeArray);
	}
	return edgeArrays;
};

/**
 * Removes repeted values
*/
PathsExplorer.prototype.uniqueArray = function (array) {
	const map = new Map();
	for (var index = 0; index < array.length; index++) {
		const value = array[index];
		if (!map.has(value.id)) {
			map.set(value.id, value);
		}
	}
	return Array.from(map.values());
};


/**
 * Remove routes and arrays
*/
PathsExplorer.prototype.removeRoutePathArrays = function (svgElement) {
	const rootElement = this.getRootElement(svgElement);

	const routeGeometryElements = rootElement.querySelectorAll('#peRoutesGeometry, #peEdgesGeometry');
	if (routeGeometryElements.length > 0) {
		for (var index = 0; index < routeGeometryElements.length; index++) {
			routeGeometryElements[index].remove();
		}
	}
};

/**
 * Get route status
*/
PathsExplorer.prototype.getRouteStatus = function (label, pathArrays, routeSample) {
	const routeLegends = this.getRouteLegends(pathArrays, routeSample);

	const routeStatus = [];
	for (let index = 0; index < routeLegends.length; index++) {
		const legend = routeLegends[index];
		routeStatus.push(legend.status);
	}

	return label + ':&nbsp;' + routeStatus.join('&nbsp;');
}

/**
 * Get route legends
*/
PathsExplorer.prototype.getRouteLegends = function (pathArrays, routeSample) {

	const routeLegends = [];

	// Edges
	if (pathArrays.routes.counts.size > 0) {
		routeLegends.push({
			'status': '<span style="color: ' + this.statLabelColorVisit + ';">' + this.statVisitLabel +
				(pathArrays.routes.counts.size > 1 ?
					pathArrays.routes.counts.size +
					'</span>&nbsp;edges'
					: '1</span>&nbsp;edge'),
			'symbol': this.statVisitLabel,
			'count': pathArrays.routes.counts.size,
			'label': (pathArrays.routes.counts.size > 1 ? 'visited edges' : 'visited edge'),
			'color': this.statLabelColorVisit
		});
	}

	// Missing
	if (pathArrays.routes.missings.size > 0) {
		routeLegends.push({
			'status': '<span style="color: ' + this.statLabelColorMissingEdge + ';">' + this.statVisitLabel +
				(pathArrays.routes.missings.size > 1 ?
					pathArrays.routes.missings.size +
					'</span>&nbsp;missing'
					: '1</span>&nbsp;missing'),
			'symbol': this.statVisitLabel,
			'count': pathArrays.routes.missings.size,
			'label': (pathArrays.routes.counts.size > 1 ? 'missing edges' : 'missing edge'),
			'color': this.statLabelColorMissingEdge
		});

	}

	// Shortest
	if (pathArrays.routes.shortests.length > 0) {
		routeLegends.push({
			'status': '<span style="display: inline-block; width: 0.80em; height: 0.80em; margin-right: 1px; background-color: ' + this.statLabelColorShortest + ';" ></span>' +
				'<span style="color: ' + this.statLabelColorShortest + ';" >' +
				(pathArrays.routes.shortests.length > 1 ?
					(pathArrays.routes.shortests.length >= routeSample ? this.pathLimitLabel : '') +
					pathArrays.routes.shortests.length +
					'</span>&nbsp;shortests'
					: '1</span>&nbsp;shortest'),
			'symbol': '<span style="display: inline-block; width: 0.80em; height: 0.80em; margin-right: 1px; background-color: ' + this.statLabelColorShortest + ';" ></span>',
			'count': (pathArrays.routes.shortests.length >= routeSample ? this.pathLimitLabel : '') + pathArrays.routes.shortests.length,
			'label': (pathArrays.routes.shortests.length >= routeSample ? 'limited ' : '') + (pathArrays.routes.shortests.length > 1 ? 'shortest routes' : 'shortest route'),
			'color': this.statLabelColorShortest
		});
	}

	// Longest
	if (pathArrays.routes.longests.length > 0) {
		routeLegends.push({
			'status': '<span style="display: inline-block; width: 0.80em; height: 0.80em; margin-right: 1px; background-color: ' + this.statLabelColorLongest + ';" ></span>' +
				'<span style="color: ' + this.statLabelColorLongest + ';" >' +
				(pathArrays.routes.longests.length > 1 ?
					(pathArrays.routes.longests.length >= routeSample ? this.pathLimitLabel : '') +
					pathArrays.routes.longests.length +
					'</span>&nbsp;longests'
					: '1</span>&nbsp;longest'),
			'symbol': '<span style="display: inline-block; width: 0.80em; height: 0.80em; margin-right: 1px; background-color: ' + this.statLabelColorLongest + ';" ></span>',
			'count': (pathArrays.routes.longests.length >= routeSample ? this.pathLimitLabel : '') + pathArrays.routes.longests.length,
			'label': (pathArrays.routes.longests.length >= routeSample ? 'limited ' : '') + (pathArrays.routes.shortests.length > 1 ? 'longest routes' : 'longest route'),
			'color': this.statLabelColorLongest
		})
	}

	return routeLegends;
}

/**
 * Hide route paths
*/
PathsExplorer.prototype.hideRoutePathArrays = function (svgElement) {
	const rootElement = this.getRootElement(svgElement);

	const routeGeometryElements = rootElement.querySelectorAll('#peRoutesGeometry, #peEdgesGeometry');
	if (routeGeometryElements.length > 0) {
		for (var index = 0; index < routeGeometryElements.length; index++) {
			routeGeometryElements[index].setAttribute('visibility', 'hidden');
		}
	}

};

/**
 * Show route paths
*/
PathsExplorer.prototype.showRoutePathArrays = function (svgElement, pathArrays) {
	const rootElement = this.getRootElement(svgElement);

	// Existing route geometries toggle 
	const routeGeometryElements = rootElement.querySelectorAll('#peRoutesGeometry, #peEdgesGeometry');
	if (routeGeometryElements.length > 0) {
		for (let index = 0; index < routeGeometryElements.length; index++) {
			const geometryElement = routeGeometryElements[index];
			if (geometryElement.hasAttribute('visibility') && geometryElement.getAttribute('visibility') === 'hidden') {
				geometryElement.removeAttribute('visibility');
			}
		}
		return;
	}

	// Create route geometry
	const routeGeometryElement = document.createElementNS('http://www.w3.org/2000/svg', 'g');
	routeGeometryElement.id = 'peRoutesGeometry';
	rootElement.prepend(routeGeometryElement);

	for (var index = 0; index < pathArrays.routes.longests.length; index++) {
		const edgeArray = pathArrays.routes.longests[index];

		for (var edgeIndex = 0; edgeIndex < edgeArray.length; edgeIndex++) {
			const edge = edgeArray[edgeIndex];

			const pathElements = svgElement.querySelectorAll('g[data-cell-id="' + edge.id + '"]>path');
			const pathElement = pathElements.length > 1 ? pathElements[1] : (pathElements.length === 1 ? pathElements[0] : null);
			const pathElementStrokeWidth = pathElement ? pathElement.getAttribute('stroke-width') : null;
			const longestStrokeWidth = pathElementStrokeWidth ? pathElementStrokeWidth * 4.5 : 3.5;

			const longestEdgeElement = document.createElementNS('http://www.w3.org/2000/svg', 'path');
			longestEdgeElement.setAttribute('id', 'peRouteLongest' + index + 'edge' + edgeIndex);
			longestEdgeElement.setAttribute('d', edge.path);
			longestEdgeElement.setAttribute('fill', 'none');
			longestEdgeElement.setAttribute('stroke-width', longestStrokeWidth);
			longestEdgeElement.setAttribute('stroke', this.statLabelColorLongest);
			routeGeometryElement.appendChild(longestEdgeElement);
		}
	}

	for (var index = 0; index < pathArrays.routes.shortests.length; index++) {
		const edgeArray = pathArrays.routes.shortests[index];

		for (var edgeIndex = 0; edgeIndex < edgeArray.length; edgeIndex++) {
			const edge = edgeArray[edgeIndex];

			const pathElements = svgElement.querySelectorAll('g[data-cell-id="' + edge.id + '"]>path');
			const pathElement = pathElements.length > 1 ? pathElements[1] : (pathElements.length === 1 ? pathElements[0] : null);
			const pathElementStrokeWidth = pathElement ? pathElement.getAttribute('stroke-width') : null;
			const shortestStrokeWidth = pathElementStrokeWidth ? pathElementStrokeWidth * 2.7 : 1.5;

			const shortestEdgeElement = document.createElementNS('http://www.w3.org/2000/svg', 'path');
			shortestEdgeElement.setAttribute('id', 'peRouteShortest' + index + 'edge' + edgeIndex);
			shortestEdgeElement.setAttribute('d', edge.path);
			shortestEdgeElement.setAttribute('fill', 'none');
			shortestEdgeElement.setAttribute('stroke-width', shortestStrokeWidth);
			shortestEdgeElement.setAttribute('stroke', this.statLabelColorShortest);
			routeGeometryElement.appendChild(shortestEdgeElement);
		}
	}

	// Create edge geometry
	const edgeGeometryElement = document.createElementNS('http://www.w3.org/2000/svg', 'g');
	edgeGeometryElement.id = 'peEdgesGeometry';
	rootElement.appendChild(edgeGeometryElement);

	// Edges count
	var index = 0;
	for (const [id, count] of pathArrays.routes.counts) {
		const edge = this.pathMaps.edgeMap.get(id);
		if (edge === undefined || edge.path === null) {
			console.warn(id + ' edge undefined or with no path');
			continue;
		}

		const node = this.pathMaps.nodeMap.get(edge.source);
		if (node === undefined || node.path === null) {
			console.warn(edge.source + ' node undefined or with no path');
		}

		// Default scale, font size and pan
		var edgeTextScale = 1;
		var edgeTextFontSize = 12;
		var edgeTextPan = 4;

		// Get scale for label geometry
		const labelGeometryElement = rootElement.querySelector('[data-cell-id="' + node.id + '-label"] g');
		if (labelGeometryElement) {
			const transform = labelGeometryElement.getAttribute('transform');
			if (transform != null && transform.length > 0) {
				const match = transform.match(/scale\(\s*([+-]?\d*\.?\d+(?:e[+-]?\d+)?)\s*\)/i);
				const scale = match ? Number(match[1]) : null;
				if (scale !== null) {
					edgeTextScale = scale;
				}
			}
		}

		// Get label font size
		const labelElement = rootElement.querySelector('[data-cell-id="' + node.id + '-label"] foreignObject>div>div>div');
		if (labelElement) {
			const computedFontSize = window.getComputedStyle(labelElement).fontSize;
			if (computedFontSize != null && computedFontSize.length > 0) {
				edgeTextFontSize = parseFloat(computedFontSize);
			}
		}

		// Scale font size and pan relative to the node label scale
		edgeTextFontSize = (edgeTextFontSize - 3) * edgeTextScale;
		edgeTextPan = edgeTextPan * edgeTextScale;

		const nodePoint = (node !== undefined || node.path === null) ? this.getStartPoint(node.path) : null;
		const edgePoint = this.getStartPoint(edge.path);
		const textPoint = this.panEdgePoint(edgePoint, nodePoint, edgeTextPan);

		const edgeTextElement = document.createElementNS('http://www.w3.org/2000/svg', 'text');
		edgeTextElement.setAttribute('id', 'peEdgeCount' + index);
		edgeTextElement.setAttribute('x', textPoint.x);
		edgeTextElement.setAttribute('y', textPoint.y);
		if (textPoint.anchor !== null) {
			edgeTextElement.setAttribute('text-anchor', textPoint.anchor);
		}
		if (textPoint.baseline !== null) {
			edgeTextElement.setAttribute('dominant-baseline', textPoint.baseline);
		}
		edgeTextElement.setAttribute('font-size', edgeTextFontSize + 'px');
		edgeTextElement.setAttribute('fill', this.statLabelColorVisit); //  'light-dark(#000000, var(--ge-light-color, #ffffff))'
		edgeTextElement.textContent = this.statVisitLabel + String(count);
		edgeGeometryElement.appendChild(edgeTextElement);

		index++;
	}

	// Missing edges 0 count
	index = 0;
	for (const id of pathArrays.routes.missings) {
		const edge = this.pathMaps.edgeMap.get(id);
		if (edge === undefined || edge.path === null) {
			console.warn(id + ' edge undefined or with no path');
			continue;
		}

		const node = this.pathMaps.nodeMap.get(edge.source);
		if (node === undefined || node.path === null) {
			console.warn(edge.source + ' node undefined or with no path');
		}

		// Default scale, font size and pan
		var edgeTextScale = 1;
		var edgeTextFontSize = 12;
		var edgeTextPan = 4;

		// Get scale for label geometry
		const labelGeometryElement = rootElement.querySelector('[data-cell-id="' + node.id + '-label"] g');
		if (labelGeometryElement) {
			const transform = labelGeometryElement.getAttribute('transform');
			if (transform != null && transform.length > 0) {
				const match = transform.match(/scale\(\s*([+-]?\d*\.?\d+(?:e[+-]?\d+)?)\s*\)/i);
				const scale = match ? Number(match[1]) : null;
				if (scale !== null) {
					edgeTextScale = scale;
				}
			}
		}

		// Get label font size
		const labelElement = rootElement.querySelector('[data-cell-id="' + node.id + '-label"] foreignObject>div>div>div');
		if (labelElement) {
			const computedFontSize = window.getComputedStyle(labelElement).fontSize;
			if (computedFontSize != null && computedFontSize.length > 0) {
				edgeTextFontSize = parseFloat(computedFontSize);
			}
		}

		// Scale font size and pan relative to the node label scale
		edgeTextFontSize = (edgeTextFontSize - 3) * edgeTextScale;
		edgeTextPan = edgeTextPan * edgeTextScale;

		const nodePoint = (node !== undefined || node.path === null) ? this.getStartPoint(node.path) : null;
		const edgePoint = this.getStartPoint(edge.path);
		const textPoint = this.panEdgePoint(edgePoint, nodePoint, edgeTextPan);

		const edgeTextElement = document.createElementNS('http://www.w3.org/2000/svg', 'text');
		edgeTextElement.setAttribute('id', 'peEdgeMissing' + index);
		edgeTextElement.setAttribute('x', textPoint.x);
		edgeTextElement.setAttribute('y', textPoint.y);
		if (textPoint.anchor !== null) {
			edgeTextElement.setAttribute('text-anchor', textPoint.anchor);
		}
		if (textPoint.baseline !== null) {
			edgeTextElement.setAttribute('dominant-baseline', textPoint.baseline);
		}
		edgeTextElement.setAttribute('font-size', edgeTextFontSize + 'px');
		edgeTextElement.setAttribute('fill', this.statLabelColorMissingEdge);
		edgeTextElement.textContent = '#0';
		edgeGeometryElement.appendChild(edgeTextElement);

		index++;
	}
};

PathsExplorer.prototype.getStartPoint = function (path) {
	const startMatch = path.match(/M\s*([-\d.]+)[,\s]+([-\d.]+)/i);
	if (startMatch !== null) {
		return { x: Number(startMatch[1]), y: Number(startMatch[2]) };
	}
	return null;
}

/**
 * Pad from edgePoint, considering nodePoint or default to edgePoint
 */
PathsExplorer.prototype.panEdgePoint = function (edgePoint, nodePoint, pad) {
	const cx = nodePoint !== null ? nodePoint.x : edgePoint.x;
	const cy = nodePoint !== null ? nodePoint.y : edgePoint.y;
	const x0 = edgePoint.x;
	const y0 = edgePoint.y;

	// Deltas
	const dx = x0 - cx;
	const dy = y0 - cy;

	// Attributes
	var x = x0;
	var y = y0;
	var anchor = null;
	var baseline = null;

	// Padding, ajust x, y, anchor and baseline
	if (Math.abs(dx) >= Math.abs(dy)) {
		// Edge leaves horizontally, label goes just above the line
		baseline = 'auto'; // text sits above y
		y = y0 - pad;
		if (dx >= 0) { anchor = 'start'; x = x0 + pad; }  // pad right
		else { anchor = 'end'; x = x0 - pad; }   		  // pad left
	} else {
		// Edge leaves vertically, label goes just beside the line
		anchor = 'start';
		x = x0 + pad;
		if (dy >= 0) { baseline = 'hanging'; y = y0 + pad; } // pad bottom
		else { baseline = 'auto'; y = y0 - pad; } pad // top
	}

	return { x, y, anchor, baseline };
}

/**
 * Create visit and cycle stats for each node
*/
PathsExplorer.prototype.createStatPathMaps = function (pathArrays) {

	const minVisitMap = new Map(); // Min visits per node, across all paths
	const maxVisitMap = new Map(); // Max visits per node, across all paths
	const distinctVisitMap = new Map(); // Distinct paths per node
	const totalVisitMap = new Map(); // Total visits per node, across all paths

	const minCycleMap = new Map(); // Min cycles per node, across all paths
	const maxCycleMap = new Map(); // Min cycles per node, across all paths
	const distinctCycleMap = new Map(); // Distinct cycles, across all paths
	const totalCycleMap = new Map(); // Min cycles per node, across all paths

	for (var index = 0; index < pathArrays.paths.length; index++) {

		const distinctSet = new Set(); // Distinct nodes per path
		const visitMap = new Map(); // Count nodes visits per path

		const pathArray = pathArrays.paths[index];
		for (var pathIndex = 0; pathIndex < pathArray.length; pathIndex++) {
			const node = pathArray[pathIndex].node;

			if (!distinctSet.has(node.id)) {
				distinctSet.add(node.id);
			}

			const visits = visitMap.get(node.id);
			if (visits) {
				visitMap.set(node.id, visits + 1);
			} else {
				visitMap.set(node.id, 1)
			}
		}

		for (const id of distinctSet) {
			const distinct = distinctVisitMap.get(id);
			if (distinct) {
				distinctVisitMap.set(id, distinct + 1);
			} else {
				distinctVisitMap.set(id, 1);
			}
		}

		for (const [id, visits] of visitMap) {
			const minVisits = minVisitMap.get(id);
			if (minVisits) {
				if (visits < minVisits) {
					minVisitMap.set(id, visits);
				}
			} else {
				minVisitMap.set(id, visits);
			}

			const maxVisits = maxVisitMap.get(id);
			if (maxVisits) {
				if (visits > maxVisits) {
					maxVisitMap.set(id, visits);
				}
			} else {
				maxVisitMap.set(id, visits);
			}

			const totalVisits = totalVisitMap.get(id);
			if (totalVisits) {
				totalVisitMap.set(id, totalVisits + visits);
			} else {
				totalVisitMap.set(id, visits);
			}

			// Cycles, more than 1 visit per path
			if (visits > 1) {
				const cycles = visits - 1;

				const minCycles = minCycleMap.get(id);
				if (minCycles) {
					if (cycles < minCycles) {
						minCycleMap.set(id, cycles);
					}
				} else {
					minCycleMap.set(id, cycles);
				}

				const maxCycles = maxCycleMap.get(id);
				if (maxCycles) {
					if (cycles > maxCycles) {
						maxCycleMap.set(id, cycles);
					}
				} else {
					maxCycleMap.set(id, cycles);
				}

				const distinct = distinctCycleMap.get(id);
				if (distinct) {
					distinctCycleMap.set(id, distinct + 1);
				} else {
					distinctCycleMap.set(id, 1);
				}

				const totalCycles = totalCycleMap.get(id);
				if (totalCycles) {
					totalCycleMap.set(id, totalCycles + cycles);
				} else {
					totalCycleMap.set(id, cycles);
				}
			}
		}
	}

	const minMaxDepthMap = new Map();
	const maxMaxDepthMap = new Map();
	const distinctMaxDepthMap = new Map();
	const totalMaxDepthMap = new Map();

	const maxDepthDistinctSet = new Set();
	const maxDepthMap = new Map();

	for (var index = 0; index < pathArrays.maxDepth.length; index++) {
		const node = pathArrays.maxDepth[index].node;

		if (!maxDepthDistinctSet.has(node.id)) {
			maxDepthDistinctSet.add(node.id);
		}

		const visits = maxDepthMap.get(node.id);
		if (visits) {
			maxDepthMap.set(node.id, visits + 1);
		} else {
			maxDepthMap.set(node.id, 1)
		}
	}

	for (const id of maxDepthDistinctSet) {
		const distinct = distinctMaxDepthMap.get(id);
		if (distinct) {
			distinctMaxDepthMap.set(id, distinct + 1);
		} else {
			distinctMaxDepthMap.set(id, 1);
		}
	}

	for (const [id, visits] of maxDepthMap) {
		const minMaxDepth = minMaxDepthMap.get(id);
		if (minMaxDepth) {
			if (visits < minMaxDepth) {
				minMaxDepthMap.set(id, visits);
			}
		} else {
			minMaxDepthMap.set(id, visits);
		}

		const maxMaxDepth = maxMaxDepthMap.get(id);
		if (maxMaxDepth) {
			if (visits > maxMaxDepth) {
				maxMaxDepthMap.set(id, visits);
			}
		} else {
			maxMaxDepthMap.set(id, visits);
		}

		const totalMaxDepth = totalMaxDepthMap.get(id);
		if (totalMaxDepth) {
			totalMaxDepthMap.set(id, totalMaxDepth + visits);
		} else {
			totalMaxDepthMap.set(id, visits);
		}
	}

	const minMaxVisitedMap = new Map();
	const maxMaxVisitedMap = new Map();
	const distinctMaxVisitedMap = new Map();
	const totalMaxVisitedMap = new Map();

	const maxVisitedDistinctSet = new Set();
	const maxVisitedMap = new Map();

	for (var index = 0; index < pathArrays.maxVisited.length; index++) {
		const node = pathArrays.maxVisited[index].node;

		if (!maxVisitedDistinctSet.has(node.id)) {
			maxVisitedDistinctSet.add(node.id);
		}

		const visits = maxVisitedMap.get(node.id);
		if (visits) {
			maxVisitedMap.set(node.id, visits + 1);
		} else {
			maxVisitedMap.set(node.id, 1)
		}
	}

	for (const id of maxVisitedDistinctSet) {
		const distinct = distinctMaxVisitedMap.get(id);
		if (distinct) {
			distinctMaxVisitedMap.set(id, distinct + 1);
		} else {
			distinctMaxVisitedMap.set(id, 1);
		}
	}

	for (const [id, visits] of maxVisitedMap) {
		const minMaxVisited = minMaxVisitedMap.get(id);
		if (minMaxVisited) {
			if (visits < minMaxVisited) {
				minMaxVisitedMap.set(id, visits);
			}
		} else {
			minMaxVisitedMap.set(id, visits);
		}

		const maxMaxVisited = maxMaxVisitedMap.get(id);
		if (maxMaxVisited) {
			if (visits > maxMaxVisited) {
				maxMaxVisitedMap.set(id, visits);
			}
		} else {
			maxMaxVisitedMap.set(id, visits);
		}

		const totalMaxVisited = totalMaxVisitedMap.get(id);
		if (totalMaxVisited) {
			totalMaxVisitedMap.set(id, totalMaxVisited + visits);
		} else {
			totalMaxVisitedMap.set(id, visits);
		}
	}

	const maps = {
		'visits': {
			'minMap': minVisitMap,
			'maxMap': maxVisitMap,
			'distinctMap': distinctVisitMap,
			'totalMap': totalVisitMap
		},
		'cycles': {
			'minMap': minCycleMap,
			'maxMap': maxCycleMap,
			'distinctMap': distinctCycleMap,
			'totalMap': totalCycleMap
		},
		'maxDepths': {
			'minMap': minMaxDepthMap,
			'maxMap': maxMaxDepthMap,
			'distinctMap': distinctMaxDepthMap,
			'totalMap': totalMaxDepthMap
		},
		'maxVisited': {
			'minMap': minMaxVisitedMap,
			'maxMap': maxMaxVisitedMap,
			'distinctMap': distinctMaxVisitedMap,
			'totalMap': totalMaxVisitedMap
		}
	};

	const labels = this.createStatLabelMaps(maps);
	const missingSet = pathArrays.missings.nodeSet;

	pathArrays.stats = {
		'maps': maps,
		'labels': labels,
		'missings': missingSet
	}

	return {
		'maps': maps,
		'labels': labels,
		'missings': missingSet
	};
};

/**
 * Create visit and cycle stat labels maps
*/
PathsExplorer.prototype.createStatLabelMaps = function (maps) {
	const vistsStatLabelMaps = this.createStatLabelMap(maps.visits, this.statVisitLabel, 'visits');
	const cycleStatLabelMaps = this.createStatLabelMap(maps.cycles, this.statCycleLabel, 'cycles', false, true);
	const maxDepthsStatLabelMaps = this.createStatMaxLabelMap(maps.maxDepths, this.statMaxDepthsLabel, 'depths');
	const maxVisitedStatLabelMaps = this.createStatMaxLabelMap(maps.maxVisited, this.statMaxVisitedLabel, 'visited');

	return {
		'visits': vistsStatLabelMaps,
		'cycles': cycleStatLabelMaps,
		'maxDepths': maxDepthsStatLabelMaps,
		'maxVisited': maxVisitedStatLabelMaps
	};
};

/**
 * Create distinct/min/max/total stats label map. Labels are short stat, titles 	
 * includes all stats. Is label not total nor max, then distinct
*/
PathsExplorer.prototype.createStatLabelMap = function (stats, icon, legend, isLabelTotal = true, isLabelMax = false) {
	const statLabelMap = new Map();
	for (const [id, total] of stats.totalMap) {
		var min = stats.minMap.get(id);
		var max = stats.maxMap.get(id);
		var distinct = stats.distinctMap.get(id);

		min = min ? min : 0;
		max = max ? max : 0;
		distinct = distinct ? distinct : 0;

		const label = icon + (isLabelTotal ? (total ? total : 0) : (isLabelMax ? max : distinct)); // is not total nor max, then distinct
		const title = icon + legend + ': ' + (total ? total : 0) + ' total, ' + distinct + ' paths, ' + max + ' max/path, ' + min + ' min/path';

		statLabelMap.set(id, { label, title });
	}
	return statLabelMap;
}

/**
 * Create stats max depth and max visited label map. If not label total nor max, then min.
 * distinct have no sense for max stats.
*/
PathsExplorer.prototype.createStatMaxLabelMap = function (stats, icon, legend, isLabelTotal = true, isLabelMax = false) {
	const statLabelMap = new Map();
	for (const [id, total] of stats.totalMap) {
		var min = stats.minMap.get(id);
		var max = stats.maxMap.get(id);
		var distinct = stats.distinctMap.get(id);

		min = min ? min : 0;
		max = max ? max : 0;
		distinct = distinct ? distinct : 0;

		const label = icon + (isLabelTotal ? (total ? total : 0) : (isLabelMax ? max : min)); // is not total nor max, then min
		const title = icon + legend + ': ' + (total ? total : 0) + ' total, ' + max + ' max, ' + min + ' min';

		statLabelMap.set(id, { label, title });
	}
	return statLabelMap;
};

/**
 * Get stat path maps status
*/
PathsExplorer.prototype.getStatStatus = function (label, pathArrays) {
	const statLegends = this.getStatLegends(pathArrays);

	const statStatus = [];
	for (let index = 0; index < statLegends.length; index++) {
		const legend = statLegends[index];
		statStatus.push(legend.status);
	}

	return label + ':&nbsp;' + statStatus.join('&nbsp;');
}

/**
 * Get stat legends
*/
PathsExplorer.prototype.getStatLegends = function (pathArrays) {
	const statLegends = [];

	const statLabelVisitsCounts = pathArrays.stats.maps.visits.totalMap.size;
	const statLabelCyclesCounts = pathArrays.stats.maps.cycles.totalMap.size;
	const statLabelMaxDepthsCounts = pathArrays.stats.maps.maxDepths.totalMap.size;
	const statLabelMaxVisitedCounts = pathArrays.stats.maps.maxVisited.totalMap.size;

	// Visits
	if (statLabelVisitsCounts > 0) {
		statLegends.push({
			'status': '<span style="color: ' + this.statLabelColorVisit + ';">' + this.statVisitLabel + statLabelVisitsCounts + '</span>&nbsp;visits',
			'symbol': this.statVisitLabel,
			'count': statLabelVisitsCounts,
			'label': (pathArrays.routes.counts.size > 1 ? 'visited nodes' : 'visited node'),
			'color': this.statLabelColorVisit
		});
	}

	// Cycles
	if (statLabelCyclesCounts > 0) {
		statLegends.push({
			'status': '<span style="color: ' + this.statLabelColorCycle + ';">' + this.statCycleLabel + statLabelCyclesCounts + '</span>&nbsp;cycles',
			'symbol': this.statCycleLabel,
			'count': statLabelCyclesCounts,
			'label': (pathArrays.routes.counts.size > 1 ? 'cycles nodes' : 'cycle node'),
			'color': this.statLabelColorCycle
		});
	}

	if (statLabelMaxDepthsCounts > 0) {
		statLegends.push({
			'status': '<span style="color: ' + this.statLabelColorMaxDepth + ';">' + this.statMaxDepthsLabel + statLabelMaxDepthsCounts + '</span>&nbsp;depths',
			'symbol': this.statMaxDepthsLabel,
			'count': statLabelMaxDepthsCounts,
			'label': (pathArrays.routes.counts.size > 1 ? 'max depth nodes' : 'max depth nodes'),
			'color': this.statLabelColorMaxDepth
		});
	}

	if (statLabelMaxVisitedCounts > 0) {
		statLegends.push({
			'status': '<span style="color: ' + this.statLabelColorMaxVisited + ';">' + this.statMaxVisitedLabel + statLabelMaxVisitedCounts + '</span>&nbsp;visited',
			'symbol': this.statMaxVisitedLabel,
			'count': statLabelMaxVisitedCounts,
			'label': (pathArrays.routes.counts.size > 1 ? 'max visited nodes' : 'max visited node'),
			'color': this.statLabelColorMaxVisited
		});
	}

	return statLegends;
}

/**
 * Remove stats in node labels
*/
PathsExplorer.prototype.removeStatPathMaps = function (svgElement) {
	var rootElement = this.getRootElement(svgElement);

	const peStatElements = rootElement.querySelectorAll('div.peStat');
	if (peStatElements.length > 0) {
		for (const peStatElement of peStatElements) {
			peStatElement.remove();
		}
	}
}

/**
 * Hide stats in node labels
*/
PathsExplorer.prototype.hideStatPathMaps = function (svgElement) {
	var rootElement = this.getRootElement(svgElement);

	const peStatElements = rootElement.querySelectorAll('div.peStat');
	if (peStatElements.length > 0) {
		for (const peStatElement of peStatElements) {
			peStatElement.hidden = true;
		}
	}
}

/**
 * Show stats in node labels
*/
PathsExplorer.prototype.showStatPathMaps = function (svgElement, pathArrays) {
	var rootElement = this.getRootElement(svgElement);

	const peStatElements = rootElement.querySelectorAll('div.peStat');
	if (peStatElements.length > 0) {
		for (const peStatElement of peStatElements) {
			peStatElement.hidden = false;
		}
		return;
	}

	index = 0;
	for (const id of pathArrays.stats.missings) {
		const labelElement = rootElement.querySelector('[data-cell-id="' + id + '-label"] foreignObject>div>div>div');
		if (!labelElement) {
			continue;
		}

		var labelElementFontSize = 12; // Default font size
		const computedFontSize = window.getComputedStyle(labelElement).fontSize;
		if (computedFontSize != null && computedFontSize.length > 0) {
			labelElementFontSize = parseFloat(computedFontSize);
		}

		var statElementCreated = false;
		var statElement = labelElement.querySelector('div.peStat');
		if (!statElement) {
			statElement = document.createElement('div');
			statElement.id = id + '-label-stat';
			statElement.classList.add('peStat');
			statElement.style.fontSize = (labelElementFontSize - 3) + 'px';
			labelElement.appendChild(statElement);
			statElementCreated = true;
		}

		const missingNodeStatElement = document.createElement('span');
		missingNodeStatElement.style.color = this.statLabelColorMissingNode;
		missingNodeStatElement.title = 'Missing node';
		missingNodeStatElement.innerHTML = '#0';
		statElement.appendChild(missingNodeStatElement);
	}

	for (const [id, visitStat] of pathArrays.stats.labels.visits) {
		const labelElement = rootElement.querySelector('[data-cell-id="' + id + '-label"] foreignObject>div>div>div');
		if (!labelElement) {
			continue;
		}

		var labelElementFontSize = 12; // Default font size
		const computedFontSize = window.getComputedStyle(labelElement).fontSize;
		if (computedFontSize != null && computedFontSize.length > 0) {
			labelElementFontSize = parseFloat(computedFontSize);
		}

		const statElement = document.createElement('div');
		statElement.id = id + '-label-stat';
		statElement.classList.add('peStat');
		statElement.style.fontSize = (labelElementFontSize - 3) + 'px';
		statElement.style.lineHeight = '1';
		labelElement.appendChild(statElement);

		const visitStatElement = document.createElement('span');
		visitStatElement.style.color = this.statLabelColorVisit;
		visitStatElement.title = visitStat.title;
		visitStatElement.innerHTML = visitStat.label;
		statElement.appendChild(visitStatElement);

		const cycleStat = pathArrays.stats.labels.cycles.get(id);
		if (cycleStat) {
			const cycleStatElement = document.createElement('span');
			cycleStatElement.style.color = this.statLabelColorCycle;
			cycleStatElement.title = cycleStat.title;
			cycleStatElement.innerHTML = ' ' + cycleStat.label;
			statElement.appendChild(cycleStatElement);
		}
	}

	for (const [id, maxDepthStat] of pathArrays.stats.labels.maxDepths) {
		const labelElement = rootElement.querySelector('[data-cell-id="' + id + '-label"] foreignObject>div>div>div');
		if (!labelElement) {
			continue;
		}

		var labelElementFontSize = 12; // Default font size
		const computedFontSize = window.getComputedStyle(labelElement).fontSize;
		if (computedFontSize != null && computedFontSize.length > 0) {
			labelElementFontSize = parseFloat(computedFontSize);
		}

		var statElementCreated = false;
		var statElement = labelElement.querySelector('div.peStat');
		if (!statElement) {
			statElement = document.createElement('div');
			statElement.id = id + '-label-stat';
			statElement.classList.add('peStat');
			statElement.style.fontSize = (labelElementFontSize - 3) + 'px';
			labelElement.appendChild(statElement);
			statElementCreated = true;
		}

		const maxDepthStatElement = document.createElement('span');
		maxDepthStatElement.style.color = this.statLabelColorMaxDepth;
		maxDepthStatElement.title = maxDepthStat.title;
		maxDepthStatElement.innerHTML = statElementCreated ? maxDepthStat.label : ' ' + maxDepthStat.label;
		statElement.appendChild(maxDepthStatElement);
	}

	for (const [id, maxVisitedStat] of pathArrays.stats.labels.maxVisited) {
		const labelElement = rootElement.querySelector('[data-cell-id="' + id + '-label"] foreignObject>div>div>div');
		if (!labelElement) {
			continue;
		}

		var labelElementFontSize = 12; // Default font size
		const computedFontSize = window.getComputedStyle(labelElement).fontSize;
		if (computedFontSize != null && computedFontSize.length > 0) {
			labelElementFontSize = parseFloat(computedFontSize);
		}

		var statElementCreated = false;
		var statElement = labelElement.querySelector('div.peStat');
		if (!statElement) {
			statElement = document.createElement('div');
			statElement.id = id + '-label-stat';
			statElement.classList.add('peStat');
			statElement.style.fontSize = (labelElementFontSize - 3) + 'px';
			labelElement.appendChild(statElement);
			statElementCreated = true;
		}

		const maxVisitedStatElement = document.createElement('span');
		maxVisitedStatElement.style.color = this.statLabelColorMaxDepth;
		maxVisitedStatElement.title = maxVisitedStat.title;
		maxVisitedStatElement.innerHTML = statElementCreated ? maxVisitedStat.label : ' ' + maxVisitedStat.label;
		statElement.appendChild(maxVisitedStatElement);
	}

};