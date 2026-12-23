/**
 * Full-screen simple explorer showing a read-only copy of the current diagram.
 */
function SimpleExplorer(srouceGraph) {
	this.sourceGraph = srouceGraph;
	this.graph = null;

	this.container = null;
	this.graphContainer = null;

	this.close = SimpleExplorer.prototype.close.bind(this);
	this.handleKeys = SimpleExplorer.prototype.handleKeys.bind(this);
	this.openDialog = SimpleExplorer.prototype.openDialog.bind(this);
};

/**
 * Add a button to the toolbar, using a encoded SVG image, 
 * similar src\main\webapp\js\grapheditor\Editor.js images
 * 
 * <svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960" width="24px" fill="#000000">
 *    <path d="M240-760L760-480L240-200Z" />
 * </svg>
 */
SimpleExplorer.prototype.addToolbarButton = function (toolbar) {
	const toolbarImage = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIGhlaWdodD0iMjRweCIgdmlld0JveD0iMCAtOTYwIDk2MCA5NjAiIHdpZHRoPSIyNHB4IiBmaWxsPSIjMDAwMDAwIj48cGF0aCBkPSJNMjQwLTc2MEw3NjAtNDgwTDI0MC0yMDBaIiAvPjwvc3ZnPg==';
	var pathsButton = toolbar.editorUi.addButton(toolbarImage, mxResources.get('paths'), mxUtils.bind(toolbar, function () {
		new SimpleExplorer(toolbar.editorUi.editor.graph).openDialog();
	}), toolbar.container);
	pathsButton.setAttribute('data-min-width', toolbar.minWidth - 120);
};

/**
 * Opens a full-screen modal dialog and renders a read-only copy 
 * of the current editor graph inside it. Needs binding because it
 * use `this`. Dependes on external `mxUtils`, `mxResources` and 
 * `mxCodec`
 */
SimpleExplorer.prototype.openDialog = function () {
	this.container = this.createContainer(this.sourceGraph);

	this.graphContainer = this.createGraphContainer();
	this.container.appendChild(this.graphContainer);

	const actions = this.createActions(this.close);
	this.container.appendChild(actions);

	window.addEventListener('keydown', this.handleKeys, true);

	this.graph = this.createGraph(this.graphContainer, this.sourceGraph);

};

/**
 * Creates the main container
 */
SimpleExplorer.prototype.createContainer = function (sourceGraph) {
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
SimpleExplorer.prototype.createGraphContainer = function () {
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
SimpleExplorer.prototype.createActions = function (close) {
	const actions = document.createElement('div');
	actions.style.position = 'absolute';
	actions.style.right = '14px';
	actions.style.top = '12px';
	actions.style.display = 'flex';
	actions.style.gap = '6px';
	actions.style.zIndex = 1;

	const closeButton = this.createButton('peClose', '\u2715', mxResources.get('close'), close);
	actions.appendChild(closeButton);

	return actions;
};

/**
 * Creates and render a clone of the source graph in the container
 */
SimpleExplorer.prototype.createGraph = function (graphContainer, sourceGraph) {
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
SimpleExplorer.prototype.handleKeys = function (event) {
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
SimpleExplorer.prototype.close = function () {

	// Removes event listeners
	window.removeEventListener('keydown', this.handleKeys, true);

	// Destroy the cloned graph
	if (this.graph !== null) {
		this.graph.destroy();
	}

	// Remove the container
	if (this.container !== null) {
		this.container.remove();
	}
};

/**
 * Creates a round button with the given text or node, title and handler,
 * also used for the controls of presentation mode. The title is the name of
 * the button for assistive technologies. Depends on `mxUtils` and `mxEvent`
 */
SimpleExplorer.prototype.createButton = function (id, text, title, click) {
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