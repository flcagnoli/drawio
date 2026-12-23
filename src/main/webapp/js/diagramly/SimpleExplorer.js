/**
 * Full-screen dialog showing a read-only copy of the current diagram.
 */
function SimpleExplorer(srouceGraph, editorUi) {
	this.sourceGraph = srouceGraph;
	this.editorUi = editorUi || null;
	this.graph = null;

	this.container = null;
	this.graphContainer = null;
	this.logWindow = null;
	this.hiddenWindows = [];

	this.close = SimpleExplorer.prototype.close.bind(this);
	this.handleKeys = SimpleExplorer.prototype.handleKeys.bind(this);
	this.handleResize = SimpleExplorer.prototype.handleResize.bind(this);
	this.handleWheel = SimpleExplorer.prototype.handleWheel.bind(this);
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
		new SimpleExplorer(toolbar.editorUi.editor.graph, toolbar.editorUi).openDialog();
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

	this.container = this.createContainer(this.sourceGraph);

	this.graphContainer = this.createGraphContainer();
	this.container.appendChild(this.graphContainer);

	const actions = this.createActions(this.close);
	this.container.appendChild(actions);

	const tools = this.createTools();
	this.container.appendChild(tools);

	const legend = this.createLegend();
	this.container.appendChild(legend);

	window.addEventListener('keydown', this.handleKeys, true);
	window.addEventListener('resize', this.handleResize);
	this.graphContainer.addEventListener('wheel', this.handleWheel, { passive: false });

	this.graph = this.createGraph(this.graphContainer, this.sourceGraph);
	this.createLogWindow();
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
 * Creates the zoom and reset tools bottom right
 */
SimpleExplorer.prototype.createTools = function () {
	const tools = document.createElement('div');
	tools.style.position = 'absolute';
	tools.style.right = '14px';
	tools.style.bottom = '14px';
	tools.style.display = 'flex';
	tools.style.flexDirection = 'column';
	tools.style.gap = '6px';
	tools.style.zIndex = 1;

	tools.appendChild(this.createButton('peZoomIn', '+', mxResources.get('zoomIn'),
		mxUtils.bind(this, function () {
			this.zoomBy(1.2);
		})));
	tools.appendChild(this.createButton('peZoomOut', '\u2212', mxResources.get('zoomOut'),
		mxUtils.bind(this, function () {
			this.zoomBy(1 / 1.2);
		})));
	tools.appendChild(this.createButton('peReset', '\u2302', mxResources.get('reset'),
		mxUtils.bind(this, function () {
			this.resetView();
		})));

	return tools;
};

/**
 * Creates the legend bottom left
 */
SimpleExplorer.prototype.createLegend = function () {
	const legend = document.createElement('div');
	legend.style.position = 'absolute';
	legend.style.left = '4px';
	legend.style.bottom = '4px';
	legend.style.display = 'flex';
	legend.style.flexDirection = 'column';
	legend.style.gap = '4px';
	legend.style.padding = '5px 6px';
	legend.style.borderRadius = '10px';
	legend.style.fontSize = '12px';
	legend.style.lineHeight = '1.3';
	legend.style.color = 'inherit';
	// legend.style.backgroundColor = 'rgba(127, 127, 127, 0.12)';
	// legend.style.border = '1px solid rgba(127, 127, 127, 0.3)';
	legend.style.backdropFilter = 'blur(6px)';
	legend.style.pointerEvents = 'none';
	legend.style.zIndex = 1;

	const items = [
		{ symbol: '#', label: 'visited node and edges' },
		{ symbol: '\uD83D\uDDD8', label: 'cycle (loops)' },
		{ symbol: '\u2715', label: 'max depth reached' },
		{ symbol: '\u2297', label: 'max visited reached' },
		{ symbol: 's\u0304', label: 'sample evently' },
		{ symbol: '\u2265', label: 'limit reached' },
		{ symbol: '\u25A0', label: 'shortest route', color: '#2e7d32' },
		{ symbol: '\u25A0', label: 'longest route', color: '#d93025' }
	];

	for (let i = 0; i < items.length; i++) {
		const row = document.createElement('div');
		row.style.display = 'flex';
		row.style.alignItems = 'center';
		row.style.gap = '8px';

		const symbol = document.createElement('span');
		symbol.style.display = 'inline-block';
		symbol.style.width = '14px';
		symbol.style.textAlign = 'center';
		if (items[i].color != null) {
			symbol.style.color = items[i].color;
		}
		mxUtils.write(symbol, items[i].symbol);

		const label = document.createElement('span');
		mxUtils.write(label, items[i].label);

		row.appendChild(symbol);
		row.appendChild(label);
		legend.appendChild(row);
	}

	return legend;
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
	this.graph = graph;
	this.resetView();

	return graph;
};

/**
 * Zooms by the given factor around the given point (or center of the container).
 */
SimpleExplorer.prototype.zoomBy = function (factor, cx, cy) {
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
 * Handles mouse wheel events to zoom around the cursor, matching the main editor.
 */
SimpleExplorer.prototype.handleWheel = function (event) {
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
 * Fits and centers the graph in the container.
 */
SimpleExplorer.prototype.resetView = function () {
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

	if ((mxEvent.isControlDown(event) || mxEvent.isMetaDown(event)) &&
		(event.keyCode == 48 || event.keyCode == 96)) {
		mxEvent.consume(event);
		return true;
	}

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
 * Creates the floating Log window, similar to TextOutlineWindow.
 */
SimpleExplorer.prototype.createLogWindow = function () {
	if (this.logWindow != null) {
		this.logWindow.setVisible(!this.logWindow.isVisible());
		return;
	}

	const div = document.createElement('div');
	div.className = 'geTextOutline';

	const tree = document.createElement('ul');
	tree.setAttribute('role', 'tree');
	tree.setAttribute('aria-label', 'Log');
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

	const logWindow = new mxWindow('Log', div, x, y, w, h, true, true);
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
	logWindow.setMinimized(true);

	const minX = Math.max(0, window.innerWidth - logWindow.div.offsetWidth - 64);
	const minY = Math.max(0, window.innerHeight - logWindow.div.offsetHeight - 14);
	logWindow.setLocation(minX, minY);

	logWindow.addListener(mxEvent.NORMALIZE, mxUtils.bind(this, function () {
		this.handleResize();
	}));
};

/**
 * Keeps the Log window within the visible viewport on resize / browser zoom.
 */
SimpleExplorer.prototype.handleResize = function () {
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
 * Close the dialog. Needs binding because it use `this.graph.destroy`
 * and `this.container.parentNode.removeChild(this.container);`
 */
SimpleExplorer.prototype.close = function () {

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