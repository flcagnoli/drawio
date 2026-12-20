/**
 * Full-screen paths explorer showing a read-only copy of the current diagram.
 */
function PathsExplorer(srouceGraph) {
	this.sourceGraph = srouceGraph;
	this.graph = null;

	this.container = null;
	this.graphContainer = null;

	this.maxDepth = 40;
	this.maxVisited = 3;
	this.duration = 1;
	this.speed = 1;

	this.pathMaps = null;
	this.pathArrays = null;

	this.playPathArrays = null;
	this.routePathArrays = null;
	this.statPathMaps = null;

	this.status = null;
	this.walk = null;
	this.play = false;
	this.route = false;
	this.stat = false;

	this.setStatus = PathsExplorer.prototype.setStatus.bind(this);
	this.clearStatus = PathsExplorer.prototype.clearStatus.bind(this);

	this.walkAnimate = PathsExplorer.prototype.walkAnimate.bind(this);
	this.clearWalk = PathsExplorer.prototype.clearWalk.bind(this);

	this.playChange = PathsExplorer.prototype.playChange.bind(this);
	this.walkChange = PathsExplorer.prototype.walkChange.bind(this);

	this.graphChange = PathsExplorer.prototype.graphChange.bind(this);
	this.statsChange = PathsExplorer.prototype.statsChange.bind(this);
	this.routesChange = PathsExplorer.prototype.routesChange.bind(this);
	this.maxDepthChange = PathsExplorer.prototype.maxDepthChange.bind(this);
	this.maxVisitedChange = PathsExplorer.prototype.maxVisitedChange.bind(this);

	this.close = PathsExplorer.prototype.close.bind(this);
	this.handleKeys = PathsExplorer.prototype.handleKeys.bind(this);
	this.openDialog = PathsExplorer.prototype.openDialog.bind(this);
};

/**
 * Colors
*/
PathsExplorer.prototype.routeShortestColor = '#90e4ba';
PathsExplorer.prototype.routeLongestColor = '#e49090';
PathsExplorer.prototype.routeMissingColor = '#ff0000';

PathsExplorer.prototype.statLabelColorVisit = '#edc3c3';
PathsExplorer.prototype.statLabelColorCycle = '#ee7979';
PathsExplorer.prototype.statLabelColorMaxDepth = '#f64f4f';
PathsExplorer.prototype.statLabelColorMaxVisited = '#ff0000';

/**
 * Detect graph pan and zoom
 */
PathsExplorer.prototype.graphChange = function () {
	if (!this.hasSvgElement()) {
		return;
	}
	const svgElement = this.getSvgElement();

	console.log('graphChange');

	// Removes play and route on pan, stats are not afected
	this.removePlayPathArrays(svgElement);
	this.removeRoutePathArrays(svgElement);

	this.linkPathsMaps(svgElement, this.pathMaps);

	if (this.isRoute()) {
		this.showRoutePathArrays(svgElement, this.getRoutePathArrays(
			this.getPathArrays(
				this.getPathMaps(svgElement, this.graph.getModel()), this.maxDepth, this.maxVisited)
		));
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

	this.play = this.animatePlayPathArrays(svgElement, this.getPlayPathArrays(
		this.getPathArrays(
			this.getPathMaps(svgElement, this.graph.getModel()), this.maxDepth, this.maxVisited)),
		this.duration, this.speed);

	this.clearStatus();
	if (this.play) {
		this.setStatus('Playing (' + this.playPathArrays.maxDuration + 's)', this.playPathArrays.maxDuration, 'Play ended (' + this.playPathArrays.maxDuration + 's)');

		if (this.isRoute()) {
			this.showRoutePathArrays(svgElement,
				this.getRoutePathArrays(
					this.getPathArrays(
						this.getPathMaps(svgElement, this.graph.getModel()), this.maxDepth, this.maxVisited)
				)
			);
		}

		this.showStatPathMaps(svgElement,
			this.getStatPathArrays(
				this.getPathArrays(
					this.getPathMaps(svgElement, this.graph.getModel()), this.maxDepth, this.maxVisited)
			)
		);
		this.setStat(true);
	} else {
		this.setStatus('Re-playing (' + this.playPathArrays.maxDuration + 's)', this.playPathArrays.maxDuration, 'Re-play ended (' + this.playPathArrays.maxDuration + 's)');
	}
};

/**
 * Walk, needs binding
 */
PathsExplorer.prototype.walkChange = function () {
	this.playChange(); // TODO: walk one at time
}

/**
 * Blink walk button
 */
PathsExplorer.prototype.walkAnimate = function () {
	if (this.walk !== null) { // Already animated
		return null;
	}

	const playLabel = document.getElementById('pePlayLabel');
	const walkLabel = document.getElementById('peWalkLabel');

	this.walk = [];
	this.walk.push(walkLabel.animate(
		[
			{ opacity: 1 },
			{ opacity: 0.3 }, // Lightest point
			{ opacity: 1 }
		],
		{
			duration: 1500, // 1.5 seconds per cycle
			iterations: Infinity,
			easing: 'ease-in-out'
		}
	));

	this.walk.push(playLabel.animate(
		[
			{ opacity: 1 },
			{ opacity: 0.3 }, // Lightest point
			{ opacity: 1 }
		],
		{
			duration: 1500, // 1.5 seconds per cycle
			iterations: Infinity,
			easing: 'ease-in-out'
		}
	));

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
PathsExplorer.prototype.routesChange = function (checked) {
	if (!this.hasSvgElement()) {
		return;
	}
	const svgElement = this.getSvgElement();

	if (!checked) {
		this.hideRoutePathArrays(svgElement);
		this.setStatus('Routes hidden', 3);
		this.route = false;
		return;
	}

	this.showRoutePathArrays(svgElement,
		this.getRoutePathArrays(
			this.getPathArrays(
				this.getPathMaps(svgElement, this.graph.getModel()), this.maxDepth, this.maxVisited)
		)
	);
	this.setStatus(this.getRouteStatus(this.routePathArrays));
	this.route = true;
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
PathsExplorer.prototype.statsChange = function (checked) {
	if (!this.hasSvgElement()) {
		return;
	}
	const svgElement = this.getSvgElement();

	if (!checked) {
		this.hideStatPathMaps(svgElement);
		this.setStatus('Stats hidden', 3);
		this.stat = false;
		return;
	}

	this.showStatPathMaps(svgElement,
		this.getStatPathArrays(
			this.getPathArrays(
				this.getPathMaps(svgElement, this.graph.getModel()), this.maxDepth, this.maxVisited)
		)
	);
	this.setStatus(this.getStatStatus(this.statPathMaps));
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
		new PathsExplorer(toolbar.editorUi.editor.graph).openDialog();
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
	this.container = this.createContainer(this.sourceGraph);

	this.graphContainer = this.createGraphContainer();
	this.container.appendChild(this.graphContainer);

	const actions = this.createActions(this.playChange, this.walkChange, this.close);
	this.container.appendChild(actions);

	const parameters = this.createParameters(this.statsChange, this.routesChange, this.maxDepthChange, this.maxVisitedChange);
	this.container.appendChild(parameters);

	window.addEventListener('keydown', this.handleKeys, true);

	this.graph = this.createGraph(this.graphContainer, this.sourceGraph);

	this.setStatus('Ready to play', 3);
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
 * Action labels
 */
PathsExplorer.prototype.walkButtonLabel = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="160 -198.44 352.1 806.54" height="16" fill="currentColor"><path d="M320 144C350.9 144 376 118.9 376 88C376 57.1 350.9 32 320 32C289.1 32 264 57.1 264 88C264 118.9 289.1 144 320 144zM233.4 291.9L256 269.3L256 338.6C256 366.6 268.2 393.3 289.5 411.5L360.9 472.7C366.8 477.8 370.7 484.8 371.8 492.5L384.4 580.6C386.9 598.1 403.1 610.3 420.6 607.8C438.1 605.3 450.3 589.1 447.8 571.6L435.2 483.5C431.9 460.4 420.3 439.4 402.6 424.2L368.1 394.6L368.1 279.4L371.9 284.1C390.1 306.9 417.7 320.1 446.9 320.1L480.1 320.1C497.8 320.1 512.1 305.8 512.1 288.1C512.1 270.4 497.8 256.1 480.1 256.1L446.9 256.1C437.2 256.1 428 251.7 421.9 244.1L404 221.7C381 192.9 346.1 176.1 309.2 176.1C277 176.1 246.1 188.9 223.4 211.7L188.1 246.6C170.1 264.6 160 289 160 314.5L160 352C160 369.7 174.3 384 192 384C209.7 384 224 369.7 224 352L224 314.5C224 306 227.4 297.9 233.4 291.9zM245.8 471.3C244.3 476.5 241.5 481.3 237.7 485.1L169.4 553.4C156.9 565.9 156.9 586.2 169.4 598.7C181.9 611.2 202.2 611.2 214.7 598.7L283 530.4C294.5 518.9 302.9 504.6 307.4 488.9L309.6 481.3L263.6 441.9C261.1 439.7 258.6 437.5 256.2 435.1L245.8 471.3z"></path></svg>';

/**
 * Creates the actions top right
 */
PathsExplorer.prototype.createActions = function (play, walk, close) {
	const actions = document.createElement('div');
	actions.style.position = 'absolute';
	actions.style.right = '14px';
	actions.style.top = '12px';
	actions.style.display = 'flex';
	actions.style.gap = '6px';
	actions.style.zIndex = 1;

	const status = this.createStatus(mxResources.get('status'));
	actions.appendChild(status);

	const playButton = this.createButton('pePlay', '\u25b6', mxResources.get('play'), play);
	actions.appendChild(playButton);

	const walkButton = this.createButton('peWalk', this.walkButtonLabel, mxResources.get('walk'), walk);
	actions.appendChild(walkButton);

	const closeButton = this.createButton('peClose', '\u2715', mxResources.get('close'), close);
	actions.appendChild(closeButton);

	return actions;
};

/**
 * Creates parameters
 */
PathsExplorer.prototype.createParameters = function (statsChange, routesChange, maxDepthChange, maxVisitedChange) {
	const content = document.createElement('div');
	content.classList.add('geFormatContent');
	content.style.position = 'absolute';
	content.style.right = '6px';
	content.style.top = '48px';

	const section = this.createSection('Parameters');
	content.appendChild(section);

	const checkBoxEntry = this.createEntry('Checkbox');
	this.createCheckbox(checkBoxEntry, 'peStatCheckbox', 'Stats', statsChange);
	this.createCheckbox(checkBoxEntry, 'peRouteCheckbox', 'Routes', routesChange);
	section.appendChild(checkBoxEntry);

	const maxDepthEntry = this.createEntry("Max depth per path");
	this.createInputIntStepper(maxDepthEntry, 'peMaxDepthInput', 'Max depth', maxDepthChange, this.maxDepth, 1, 999);
	section.appendChild(maxDepthEntry);

	const maxVistedEntry = this.createEntry('Max visited per node');
	this.createInputIntStepper(maxVistedEntry, 'peMaxVisitedInput', 'Max visited', maxVisitedChange, this.maxVisited, 1, 999);
	section.appendChild(maxVistedEntry);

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
PathsExplorer.prototype.createInputIntStepper = function (entry, id, name, change, init, min, max) {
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
	input.value = init;
	entry.appendChild(input);

	mxEvent.addListener(input, 'input', function (event) {
		event.target.value = parseInt(event.target.value.replace(/\D/g, ''));
		change(event.target.value);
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
		const value = parseInt(input.value.replace(/\D/g, ''));
		if (!isNaN(value) && value < max) {
			input.value = value + 1;
			change(input.value);
		}
		mxEvent.consume(event);
	});

	const stepperDown = document.createElement('div');
	stepperDown.style.height = '9px';
	stepperDown.style.width = '10px';
	stepperDown.style.backgroundImage = 'url("data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIGhlaWdodD0iMjRweCIgdmlld0JveD0iMCAtOTYwIDk2MCA5NjAiIHdpZHRoPSIyNHB4IiBmaWxsPSIjMDAwMDAwIj48cGF0aCBkPSJNNDgwLTM2MCAyODAtNTYwaDQwMEw0ODAtMzYwWiIvPjwvc3ZnPg==")';
	stepper.appendChild(stepperDown);

	mxEvent.addListener(stepperDown, 'click', function (event) {
		const value = parseInt(input.value.replace(/\D/g, ''));
		if (!Number.isNaN(value) && value > min) {
			input.value = value - 1;
			change(input.value);
		}
		mxEvent.consume(event);
	});

	return input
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
	const bounds = graph.getGraphBounds();
	if (bounds.width > 0 && bounds.height > 0) {
		graph.maxFitScale = 1;
		graph.fit(40);
		graph.maxFitScale = null;
		graph.center(true, true);
	}
	else {
		graph.view.scaleAndTranslate(1, 0, 0);
	}

	graph.view.addListener(mxEvent.TRANSLATE, this.graphChange);
	graph.view.addListener(mxEvent.SCALE, this.graphChange);
	graph.view.addListener(mxEvent.SCALE_AND_TRANSLATE, this.graphChange);
	mxEvent.addListener(graphContainer, 'scroll', this.graphChange);

	return graph;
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
					mxUtils.getCurrentStyle(buttonElements[index]).visibility != 'hidden') {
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

	window.removeEventListener('keydown', this.handleKeys, true);

	if (this.status !== null) {
		clearTimeout(this.status);
		this.status = null;
	}

	if (this.walk !== null) {
		for (var index = 0; index < this.walk.length; index++) {
			const animate = this.walk[index];
			animate.cancel();
		}
		this.walk = null;
	}

	if (this.graph !== null) {
		this.graph.destroy();
	}

	if (this.container !== null) {
		this.container.remove();
	}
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
PathsExplorer.prototype.getPathMaps = function (svgElement, mxGraphModel) {
	if (this.pathMaps === null) {
		this.pathMaps = this.createPathMaps(mxGraphModel);
		this.linkPathsMaps(svgElement, this.pathMaps);
		console.log(this.pathMaps);
	}
	return this.pathMaps;
};

/**
 * Create graph maps for node and edges form a graph model
 */
PathsExplorer.prototype.createPathMaps = function (mxGraphModel) {
	const mxCellMap = new Map();
	const edgeMap = new Map();
	const nodeMap = new Map();

	var edgeIndex = 0;
	const mxCells = mxGraphModel.getCells();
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
					const label = labelValue ? labelValue : '#' + String(nodeIndex);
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
					const label = labelValue ? labelValue : '#' + String(nodeIndex);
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
PathsExplorer.prototype.getPathArrays = function (pathMaps, maxDepth, maxVisited) {
	if (this.pathArrays === null) {
		this.pathArrays = this.walkPathMaps(pathMaps, maxDepth, maxVisited);
		console.log(this.pathArrays);
	}
	return this.pathArrays;
};

/**
 * Create path arrays
 */
PathsExplorer.prototype.walkPathMaps = function (pathMaps, maxDepth = Infinity, maxVisited = Infinity) {
	if (pathMaps === null) {
		return null;
	}

	const nodeMap = pathMaps.nodeMap;

	const pathArrays = [];
	const maxDepthArrays = [];
	const maxVisitedArrays = [];

	function walkNode(node, visited, depth, pathArray) {
		if (node.end) {
			// TODO: repeted paths and limit
			pathArrays.push([...pathArray]);
			return;
		}

		if (depth >= maxDepth) {
			maxDepthArrays.push({ 'node': node, 'depth': depth, 'path': [...pathArray] });
			return;
		}

		// if (node.sources.lenght > 0) {
		for (const edge of node.sources) {
			const target = nodeMap.get(edge.target);

			var visit = visited.get(target.id);
			if (visit) {
				if (visit >= maxVisited) {
					maxVisitedArrays.push({ 'node': target, 'visit': visit, 'path': [...pathArray] });
					continue;
				}
				visited.set(target.id, visit++);
			} else {
				visit = 1;
				visited.set(target.id, 1);
			}

			pathArray.push({ 'node': target, 'edge': edge, 'visit': visit });

			walkNode(target, visited, depth + 1, pathArray);

			pathArray.splice(-1);

			visited.delete(target.id);
		}
		// } else {
		// 	// TODO: not ended arrays
		// }

		return;
	};

	for (const [key, node] of nodeMap) {
		if (node.start) {
			walkNode(node, new Map(), 1, [{ 'node': node, 'edge': null, 'visit': 1 }]);
		}
	}

	return { 'paths': pathArrays, 'maxDepth': maxDepthArrays, 'maxVisited': maxVisitedArrays };
};

/**
 * Remove path arrays
 */
PathsExplorer.prototype.removePathArrays = function () {
	this.pathArrays = null;
};

/**
 * Get node arrays
*/
PathsExplorer.prototype.getNodeArrays = function (pathsArrays) {
	const nodePaths = [];
	for (var index = 0; index < pathsArrays.paths.length; index++) {
		const pathArray = pathsArrays.paths[index];

		const nodePath = [];
		for (var pathIndex = 0; pathIndex < pathArray.length; pathIndex++) {
			const node = pathArray[pathIndex].node;
			if (node !== null) {
				nodePath.push(node);
			}
		}
		nodePaths.push(nodePath);
	}
	return nodePaths;
};

/**
 * Get edge arrays, exclude first null
*/
PathsExplorer.prototype.getEdgeArrays = function (pathsArrays) {
	const edgeArrays = [];
	for (var index = 0; index < pathsArrays.paths.length; index++) {
		const pathArray = pathsArrays.paths[index];

		const edgePath = [];
		for (var pathIndex = 0; pathIndex < pathArray.length; pathIndex++) {
			const edge = pathArray[pathIndex].edge;
			if (edge !== null) {
				edgePath.push(edge);
			}
		}
		edgeArrays.push(edgePath);
	}
	return edgeArrays;
};

/**
 * Get linear path arrays
*/
PathsExplorer.prototype.getLinearPathArrays = function (pathsArrays) {
	const linearPathArrays = [];
	for (var index = 0; index < pathsArrays.paths.length; index++) {
		const pathArray = pathsArrays.paths[index];

		const linearPathArray = [];
		for (var pathIndex = 0; pathIndex < pathArray.length; pathIndex++) {
			const edge = pathArray[pathIndex].edge; // Start edge should be null
			if (edge !== null && edge.path !== null) {
				linearPathArray.push(edge.path);
			}
			const node = pathArray[pathIndex].node;
			if (node !== null && node.path !== null) {
				linearPathArray.push(node.path);
			}
		}
		linearPathArrays.push(linearPathArray);
	}
	return linearPathArrays;
}

/**
 * Get play path arrays lazy
 */
PathsExplorer.prototype.getPlayPathArrays = function (pathArrays, duration, speed) {
	if (this.playPathArrays === null) {
		this.playPathArrays = this.createPlayPathArrays(pathArrays, duration, speed);
		console.log(this.playPathArrays);
	}
	return this.playPathArrays;
};

/**
 * Create play path arrays
 */
PathsExplorer.prototype.createPlayPathArrays = function (pathArrays, duration = 1, speed = 1) {
	const nodeArrays = this.getNodeArrays(pathArrays);
	const edgeArrays = this.getEdgeArrays(pathArrays);
	const linearPathArrays = this.getLinearPathArrays(pathArrays);

	const nodelabelArray = [];
	for (var index = 0; index < nodeArrays.length; index++) {
		const nodeArray = nodeArrays[index];

		const labels = [];
		for (var edgeIndex = 0; edgeIndex < nodeArray.length; edgeIndex++) {
			const node = nodeArray[edgeIndex];
			labels.push(node.label ? node.label : '?')
		}
		nodelabelArray.push(labels.join(' > '));
	}

	const edgeLabelArray = [];
	for (var index = 0; index < edgeArrays.length; index++) {
		const edgeArray = edgeArrays[index];

		const labels = [];
		for (var edgeIndex = 0; edgeIndex < edgeArray.length; edgeIndex++) {
			const edge = edgeArray[edgeIndex];
			labels.push(edge.label ? edge.label : '?')
		}
		edgeLabelArray.push(labels.join(' > '));
	}

	const pathArray = [];
	for (var index = 0; index < linearPathArrays.length; index++) {
		const linearPathArray = linearPathArrays[index];

		var first = true;
		var paths = [];
		for (var pathIndex = 0; pathIndex < linearPathArray.length; pathIndex++) {
			const path = linearPathArray[pathIndex];

			if (path === null || typeof path !== 'string' || path.trim().length === 0) {
				continue;
			}
			if (first) {
				paths.push(path);
				first = false;
			} else {
				paths.push(path.replace(/^M/, 'L'));
			}
		}
		pathArray.push(paths.join(''));
	}

	const durationArray = [];
	for (var index = 0; index < nodeArrays.length; index++) {
		const nodeArray = nodeArrays[index];

		var pathDuration = 0;
		for (var edgeIndex = 0; edgeIndex < nodeArray.length; edgeIndex++) {
			const node = nodeArray[edgeIndex];
			pathDuration += duration;
		}
		durationArray.push(Math.round(pathDuration * speed));
	}

	var maxDuration = 0;
	for (var index = 0; index < durationArray.length; index++) {
		if (durationArray[index] > maxDuration) {
			maxDuration = durationArray[index];
		}
	}

	return { 'paths': pathArray, 'durations': durationArray, 'maxDuration': maxDuration, 'nodeLabels': nodelabelArray, 'edgeLabels': edgeLabelArray };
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

	var playGeometryElement = rootElement.querySelector('g[data-cell-id="pePlayGeometry"]');
	if (playGeometryElement !== null) {
		playGeometryElement.remove();
		svgElement.setCurrentTime(0);
		this.playPathArrays = null;
	}

	this.playPathArrays = null;
}

/**
 * Toggle play path arrays by adding circles with animations
 */
PathsExplorer.prototype.animatePlayPathArrays = function (svgElement, playPathArrays) {
	if (playPathArrays === null) {
		return false;
	}

	var rootElement = this.getRootElement(svgElement);

	var playGeometryElement = rootElement.querySelector('g[data-cell-id="pePlayGeometry"]');
	if (!playGeometryElement) {
		playGeometryElement = document.createElementNS('http://www.w3.org/2000/svg', 'g');
		playGeometryElement.setAttribute('data-cell-id', 'pePlayGeometry');
		rootElement.appendChild(playGeometryElement);
	} else {
		svgElement.setCurrentTime(0);
		return false;
	}

	const paths = playPathArrays.paths;
	const durations = playPathArrays.durations;

	const defsElement = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
	for (var index = 0; index < paths.length; index++) {
		const path = paths[index];

		const pathElement = document.createElementNS('http://www.w3.org/2000/svg', 'path');
		pathElement.setAttribute('id', 'pePlay' + index + 'Path');
		pathElement.setAttribute('d', path);
		defsElement.appendChild(pathElement);
	}
	playGeometryElement.appendChild(defsElement);

	const playElements = [];
	for (var index = 0; index < paths.length; index++) {
		const duration = index < durations.length ? durations[index] : durations[durations.length];

		const playElement = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
		playElement.setAttribute('data-cell-id', 'pePlay' + index);
		playElement.setAttribute('r', '5');
		playElement.setAttribute('fill', '#ef4444');

		const animateMotionElement = document.createElementNS('http://www.w3.org/2000/svg', 'animateMotion');
		animateMotionElement.setAttribute('id', 'pePlay' + index + 'Motion');
		animateMotionElement.setAttribute('dur', duration + 's');
		animateMotionElement.setAttribute('repeatCount', '1');
		animateMotionElement.setAttribute('fill', 'freeze');
		animateMotionElement.setAttribute('rotate', 'auto');

		const mpathElement = document.createElementNS('http://www.w3.org/2000/svg', 'mpath');
		mpathElement.setAttribute('href', '#pePlay' + index + 'Path');

		const setElement = document.createElementNS('http://www.w3.org/2000/svg', 'set');
		setElement.setAttribute('attributeName', 'display');
		setElement.setAttribute('to', 'none');
		setElement.setAttribute('begin', 'pePlay' + index + 'Motion.end+1s');

		animateMotionElement.appendChild(mpathElement);
		playElement.appendChild(animateMotionElement);
		playElement.appendChild(setElement);
		playElements.push(playElement);
	}

	svgElement.setCurrentTime(0);
	for (var index = 0; index < playElements.length; index++) {
		playGeometryElement.appendChild(playElements[index]);
	}
	return true;

};

/**
 * Get route path arrays lazy
 */
PathsExplorer.prototype.getRoutePathArrays = function (pathArrays) {
	if (this.routePathArrays === null) {
		this.routePathArrays = this.createRoutePathArrays(pathArrays);
		console.log(this.routePathArrays);
	}
	return this.routePathArrays;
};

/**
 * Create a shortest and longest route paths from edges
*/
PathsExplorer.prototype.createRoutePathArrays = function (pathArrays) {
	const edgePaths = this.getEdgeArrays(pathArrays);
	// const edgeCountMap = new Map();

	var shortestRoutes = [edgePaths[0]];
	var shortestRouteLength = edgePaths[0].length;

	var longestRoutes = [edgePaths[0]];
	var longestRouteLength = edgePaths[0].length;

	for (var index = 1; index < edgePaths.length; index++) {
		const edgePath = edgePaths[index];

		if (edgePath.length < shortestRouteLength) {
			shortestRoutes = [edgePath];
			shortestRouteLength = edgePath.length;
		} else if (edgePath.length == shortestRouteLength) {
			shortestRoutes.push(edgePath);
		}

		if (edgePath.length > longestRouteLength) {
			longestRoutes = [edgePath];
			longestRouteLength = edgePath.length
		} else if (edgePath.length == longestRouteLength) {
			longestRoutes.push(edgePath);
		}

		// for (var edgeIndex = 0; edgeIndex < edgePath.length; edgeIndex++) {
		// 	const edge = edgePath[edgeIndex];
		// 	const edgeCount = edgeCountMap.get(edge.id);
		// 	if (edgeCount === undefined) {
		// 		edgeCountMap.set(edge.id, 1);
		// 	} else {
		// 		edgeCountMap.set(edge.id, edgeCount + 1);
		// 	}
		// }
	}

	const edgeCountMap = new Map();
	for (var index = 0; index < edgePaths.length; index++) {
		const edgePath = edgePaths[index];

		for (var edgeIndex = 0; edgeIndex < edgePath.length; edgeIndex++) {
			const edge = edgePath[edgeIndex];
			const edgeCount = edgeCountMap.get(edge.id);
			if (edgeCount === undefined) {
				edgeCountMap.set(edge.id, 1);
			} else {
				edgeCountMap.set(edge.id, edgeCount + 1);
			}
		}
	}

	const edgeMissingSet = new Set();
	for (const [id, edge] of this.pathMaps.edgeMap) {
		const edgeCount = edgeCountMap.get(id);
		if (edgeCount === undefined) {
			edgeMissingSet.add(id);
		}
	}

	const shortestRoutePaths = [];
	for (var index = 0; index < shortestRoutes.length; index++) {
		const shortestRoute = shortestRoutes[index];
		const shortestEdges = this.uniqueRouteEdges(shortestRoute);
		shortestRoutePaths.push(this.createLinearRouteArrays(shortestEdges));
	}
	const longestRoutePaths = [];
	for (var index = 0; index < longestRoutes.length; index++) {
		const longestRoute = longestRoutes[index];
		const longestEdges = this.uniqueRouteEdges(longestRoute);
		longestRoutePaths.push(this.createLinearRouteArrays(longestEdges));
	}

	return { 'shortests': shortestRoutePaths, 'longests': longestRoutePaths, 'edgeCountMap': edgeCountMap, 'edgeMissingSet': edgeMissingSet };
};

PathsExplorer.prototype.getPathLengths = function (paths) {
	const pathLengths = [];
	for (var index = 0; index < paths.length; index++) {
		const path = paths[index];
		pathLengths.push(path.length);
	}
	return pathLengths;
}

/**
 * Removes repeted edges in a route
*/
PathsExplorer.prototype.uniqueRouteEdges = function (route) {
	const edgeMap = new Map();
	for (var index = 0; index < route.length; index++) {
		const edge = route[index];
		if (!edgeMap.has(edge.id)) {
			edgeMap.set(edge.id, edge);
		}
	}
	return Array.from(edgeMap.values());
}

/**
 * Create a linear route path form a arrays. Supports path arrays, node arrays, or edge arrays.
 * Path are interrupted, respecting intermediate moves, contrary to play arrays where 
 * dots move continually over nodes and edges.
*/
PathsExplorer.prototype.createLinearRouteArrays = function (arrays) {
	const paths = [];
	for (var index = 0; index < arrays.length; index++) {
		const array = arrays[index];
		if (array) {
			if (typeof array == 'string' && array.trim().length > 0) {
				paths.push(array);
			} else if (array.path && typeof array.path == 'string' && array.path.trim().length > 0) {
				paths.push(array.path);
			}
		}
	}
	if (paths.length <= 0) {
		return null;
	}
	return paths.join(' ');
};

/**
 * Remove routes and arrays
*/
PathsExplorer.prototype.removeRoutePathArrays = function (svgElement) {

	var rootElement = this.getRootElement(svgElement);

	var routeGeometryElement = rootElement.querySelector('g[data-cell-id="peRoutesGeometry"]');
	if (routeGeometryElement) {
		routeGeometryElement.remove();
	}

	var edgesGeometryElement = rootElement.querySelector('g[data-cell-id="peEdgesGeometry"]');
	if (edgesGeometryElement) {
		edgesGeometryElement.remove();
	}

	this.routePathArrays = null;
	this.routePathArrays = null;
};

/**
 * Get route path status
*/
PathsExplorer.prototype.getRouteStatus = function (routePathArrays) {
	const routeStatus = 'Routes:&nbsp;' +
		(routePathArrays.shortests.length > 0 ?
			'<span style="display: inline-block; width: 0.80em; height: 0.80em; background-color: ' + this.routeShortestColor + ';" ></span>' +
			(routePathArrays.shortests.length > 1 ?
				'shortests(' +
				routePathArrays.shortests.length + ')&nbsp;' :
				'shortest&nbsp;') : '') +
		(routePathArrays.longests.length > 0 ?
			'<span style="display: inline-block; width: 0.80em; height: 0.80em; background-color: ' + this.routeLongestColor + ';" ></span>' +
			(routePathArrays.longests.length > 1 ?
				'longests(' +
				routePathArrays.longests.length + ')&nbsp;' :
				'longest&nbsp;') : '') +
		(routePathArrays.edgeCountMap.size > 0 ?
			'<span style="font-weight: bold;">#</span>' +
			(routePathArrays.edgeCountMap.size > 1 ?
				'edges(' +
				routePathArrays.edgeCountMap.size + ')&nbsp;' :
				'edge&nbsp;') : '') +
		(routePathArrays.edgeMissingSet.size > 0 ?
			'<span style="color: ' + this.routeMissingColor + ';">#</span>' +
			(routePathArrays.edgeMissingSet.size > 1 ?
				'missing(' +
				routePathArrays.edgeMissingSet.size + ')' :
				'missing') : '');

	return routeStatus;
}

/**
 * Hide route paths
*/
PathsExplorer.prototype.hideRoutePathArrays = function (svgElement) {

	var rootElement = this.getRootElement(svgElement);

	var routeGeometryElement = rootElement.querySelector('g[data-cell-id="peRoutesGeometry"]');
	if (routeGeometryElement) {
		routeGeometryElement.setAttribute('display', 'none');
	}

	var edgeGeometryElement = rootElement.querySelector('g[data-cell-id="peEdgesGeometry"]');
	if (edgeGeometryElement) {
		edgeGeometryElement.setAttribute('display', 'none');
	}
};

/**
 * Show route paths
*/
PathsExplorer.prototype.showRoutePathArrays = function (svgElement, routePathArrays) {

	var rootElement = this.getRootElement(svgElement);

	var routeGeometryElement = rootElement.querySelector('g[data-cell-id="peRoutesGeometry"]');
	if (!routeGeometryElement) {
		routeGeometryElement = document.createElementNS('http://www.w3.org/2000/svg', 'g');
		routeGeometryElement.setAttribute('data-cell-id', 'peRoutesGeometry');
		rootElement.prepend(routeGeometryElement);
	} else {
		if (routeGeometryElement.hasAttribute('display') && routeGeometryElement.getAttribute('display') === 'none') {
			routeGeometryElement.removeAttribute('display');
			return;
		}
	}

	for (var index = 0; index < routePathArrays.longests.length; index++) {
		const longestPath = routePathArrays.longests[index];

		const longestElement = document.createElementNS('http://www.w3.org/2000/svg', 'path');
		longestElement.setAttribute('id', 'peRoutesLongest' + index);
		longestElement.setAttribute('d', longestPath);
		longestElement.setAttribute('fill', 'none');
		longestElement.setAttribute('stroke-width', '4');
		longestElement.setAttribute('stroke', this.routeLongestColor);
		routeGeometryElement.appendChild(longestElement);
	}

	for (var index = 0; index < routePathArrays.shortests.length; index++) {
		const shortestPath = routePathArrays.shortests[index];

		const shortestElement = document.createElementNS('http://www.w3.org/2000/svg', 'path');
		shortestElement.setAttribute('id', 'peRoutesShortest' + index);
		shortestElement.setAttribute('d', shortestPath);
		shortestElement.setAttribute('fill', 'none');
		shortestElement.setAttribute('stroke-width', '2');
		shortestElement.setAttribute('stroke', this.routeShortestColor);
		routeGeometryElement.appendChild(shortestElement);
	}

	var edgeGeometryElement = rootElement.querySelector('g[data-cell-id="peEdgesGeometry"]');
	if (!edgeGeometryElement) {
		edgeGeometryElement = document.createElementNS('http://www.w3.org/2000/svg', 'g');
		edgeGeometryElement.setAttribute('data-cell-id', 'peEdgesGeometry');
		rootElement.appendChild(edgeGeometryElement);
	} else {
		if (edgeGeometryElement.hasAttribute('display') && edgeGeometryElement.getAttribute('display') === 'none') {
			edgeGeometryElement.removeAttribute('display');
			return;
		}
	}

	var index = 0;
	for (const [id, edgeCount] of routePathArrays.edgeCountMap) {
		const edge = this.pathMaps.edgeMap.get(id); // TODO: this.pathMaps as parameter
		if (edge === undefined || edge.path === null) {
			console.warn(id + ' edge undefined or with no path');
			continue;
		}

		var nodePoint = null;
		if (edge.source !== null) {
			const node = this.pathMaps.nodeMap.get(edge.source); // TODO: this.pathMaps as parameter
			if (node !== undefined || node.path === null) {
				const startNodeMatch = node.path.match(/M\s*([-\d.]+)[,\s]+([-\d.]+)/i);
				if (startNodeMatch === null) {
					console.warn(edge.source + ' node with no starting point');
				} else {
					nodePoint = startNodeMatch ? { x: Number(startNodeMatch[1]), y: Number(startNodeMatch[2]) } : null;
				}
			} else {
				console.warn(edge.source + ' node undefined or with no path');
			}
		}

		const startEdgeMatch = edge.path.match(/M\s*([-\d.]+)[,\s]+([-\d.]+)/i);
		if (startEdgeMatch === null) {
			console.warn(id + ' edge with no starting point');
			continue;
		}
		const edgePoint = startEdgeMatch ? { x: Number(startEdgeMatch[1]), y: Number(startEdgeMatch[2]) } : null;

		// Pad from edgePoint, considering nodePoint or default to edgePoint
		const pad = 4;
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

		const edgeText = document.createElementNS('http://www.w3.org/2000/svg', 'text');
		edgeText.setAttribute('id', 'peEdgeCount' + index);
		edgeText.setAttribute('x', x);
		edgeText.setAttribute('y', y);
		if (anchor !== null) {
			edgeText.setAttribute('text-anchor', anchor);
		}
		if (baseline !== null) {
			edgeText.setAttribute('dominant-baseline', baseline);
		}
		edgeText.setAttribute('font-size', '8px');
		edgeText.setAttribute('fill', 'light-dark(#000000, var(--ge-light-color, #ffffff))');
		edgeText.textContent = '#' + String(edgeCount);
		edgeGeometryElement.appendChild(edgeText);

		index++;
	}

	index = 0;
	for (const id of routePathArrays.edgeMissingSet) {
		const edge = this.pathMaps.edgeMap.get(id); // TODO: this.pathMaps as parameter
		if (edge === undefined || edge.path === null) {
			console.warn(id + ' edge undefined or with no path');
			continue;
		}

		const node = this.pathMaps.nodeMap.get(edge.source); // TODO: this.pathMaps as parameter
		if (node === undefined || node.path === null) {
			console.warn(edge.source + ' node undefined or with no path');
		}

		const nodePoint = (node !== undefined || node.path === null) ? this.getStartPoint(node.path) : null;
		const edgePoint = this.getStartPoint(edge.path);
		const textPoint = this.panEdgePoint(edgePoint, nodePoint);

		const edgeText = document.createElementNS('http://www.w3.org/2000/svg', 'text');
		edgeText.setAttribute('id', 'peEdgeMissing' + index);
		edgeText.setAttribute('x', textPoint.x);
		edgeText.setAttribute('y', textPoint.y);
		if (textPoint.anchor !== null) {
			edgeText.setAttribute('text-anchor', textPoint.anchor);
		}
		if (textPoint.baseline !== null) {
			edgeText.setAttribute('dominant-baseline', textPoint.baseline);
		}
		edgeText.setAttribute('font-size', '8px');
		edgeText.setAttribute('fill', this.routeMissingColor);
		edgeText.textContent = '#';
		edgeGeometryElement.appendChild(edgeText);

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
PathsExplorer.prototype.panEdgePoint = function (edgePoint, nodePoint) {
	const pad = 4;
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
 * Get stat path arrays lazy
 */
PathsExplorer.prototype.getStatPathArrays = function (pathArrays) {
	if (this.statPathMaps === null) {
		this.statPathMaps = this.createStatPathMaps(pathArrays);
		console.log(this.statPathMaps);
	}
	return this.statPathMaps;
};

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

	return { maps, labels };
};

/**
 * Create visit and cycle stat labels maps
*/
PathsExplorer.prototype.createStatLabelMaps = function (maps) {
	const vistsStatLabelMaps = this.createStatLabelMap(maps.visits, '#', 'visits');
	const cycleStatLabelMaps = this.createStatLabelMap(maps.cycles, '\ud83d\uddd8', 'cycles', false, true);
	const maxDepthsStatLabelMaps = this.createStatMaxLabelMap(maps.maxDepths, '\u2715', 'depths');
	const maxVisitedStatLabelMaps = this.createStatMaxLabelMap(maps.maxVisited, '\u2297', 'visited');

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
PathsExplorer.prototype.getStatStatus = function (statPathMaps) {
	const statLabelVisitsCounts = statPathMaps.maps.visits.totalMap.size;
	const statLabelCyclesCounts = statPathMaps.maps.cycles.totalMap.size;
	const statLabelMaxDepthsCounts = statPathMaps.maps.maxDepths.totalMap.size;
	const statLabelMaxVisitedCounts = statPathMaps.maps.maxVisited.totalMap.size;

	const statStatus = 'Stats:&nbsp;' +
		(statLabelVisitsCounts > 0 ?
			'<span style="color: ' + this.statLabelColorVisit + ';">#visits(' + statLabelVisitsCounts + ')</span>&nbsp;' : '') +
		(statLabelCyclesCounts > 0 ?
			'<span style="color: ' + this.statLabelColorCycle + ';">\ud83d\uddd8cycles(' + statLabelCyclesCounts + ')</span>&nbsp;' : '') +
		(statLabelMaxDepthsCounts > 0 ?
			'<span style="color: ' + this.statLabelColorMaxDepth + ';">\u2715depths(' + statLabelMaxDepthsCounts + ')</span>&nbsp;' : '') +
		(statLabelMaxVisitedCounts > 0 ?
			'<span style="color: ' + this.statLabelColorMaxVisited + ';">\u2297visited(' + statLabelMaxVisitedCounts + ')</span>' : '');

	return statStatus;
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

	this.statPathMaps = null;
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
PathsExplorer.prototype.showStatPathMaps = function (svgElement, statPathMaps) {
	if (statPathMaps === null) {
		return;
	}

	var rootElement = this.getRootElement(svgElement);

	const peStatElements = rootElement.querySelectorAll('div.peStat');
	if (peStatElements.length > 0) {
		for (const peStatElement of peStatElements) {
			peStatElement.hidden = false;
		}
		return;
	}

	const statLabelMaps = statPathMaps.labels;
	for (const [id, visitStat] of statLabelMaps.visits) {
		const labelElement = rootElement.querySelector('[data-cell-id="' + id + '-label"] foreignObject>div>div>div');
		if (!labelElement) {
			continue;
		}

		const labelElementFontSize = parseFloat(window.getComputedStyle(labelElement).fontSize);

		const statElement = document.createElement('div');
		statElement.id = id + '-label-stat';
		statElement.setAttribute('data-cell-id', id + '-label-stat');
		statElement.classList.add('peStat');
		statElement.style.fontSize = (labelElementFontSize - 3) + 'px';
		labelElement.appendChild(statElement);

		const visitStatElement = document.createElement('span');
		visitStatElement.style.color = this.statLabelColorVisit;
		visitStatElement.title = visitStat.title;
		visitStatElement.innerHTML = visitStat.label;
		statElement.appendChild(visitStatElement);

		const cycleStat = statLabelMaps.cycles.get(id);
		if (cycleStat) {
			const cycleStatElement = document.createElement('span');
			cycleStatElement.style.color = this.statLabelColorCycle;
			cycleStatElement.title = cycleStat.title;
			cycleStatElement.innerHTML = ' ' + cycleStat.label;
			statElement.appendChild(cycleStatElement);
		}
	}

	for (const [id, maxDepthStat] of statLabelMaps.maxDepths) {
		const labelElement = rootElement.querySelector('[data-cell-id="' + id + '-label"] foreignObject>div>div>div');
		if (!labelElement) {
			continue;
		}
		const labelElementFontSize = parseFloat(window.getComputedStyle(labelElement).fontSize);

		var statElementCreated = false;
		var statElement = labelElement.querySelector('div.peStat');
		if (!statElement) {
			statElement = document.createElement('div');
			statElement.id = id + '-label-stat';
			statElement.setAttribute('data-cell-id', id + '-label-stat');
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

	for (const [id, maxVisitedStat] of statLabelMaps.maxVisited) {
		const labelElement = rootElement.querySelector('[data-cell-id="' + id + '-label"] foreignObject>div>div>div');
		if (!labelElement) {
			continue;
		}
		const labelElementFontSize = parseFloat(window.getComputedStyle(labelElement).fontSize);

		var statElementCreated = false;
		var statElement = labelElement.querySelector('div.peStat');
		if (!statElement) {
			statElement = document.createElement('div');
			statElement.id = id + '-label-stat';
			statElement.setAttribute('data-cell-id', id + '-label-stat');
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