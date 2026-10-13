/// JobTitleField — TextField with an inline suggestion dropdown.
///
/// Types → 250 ms debounce → ESCO query → results appear in an overlay
/// pinned directly under the field. Tap → fills the field. If nothing
/// matches, a "Use '<text>'" row lets the user keep what they typed.
///
/// [overrideToken] is used during signup (signup-scoped JWT).
library;

import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../data/job_titles_repository.dart';
import '../providers/job_titles_providers.dart';

class JobTitleField extends ConsumerStatefulWidget {
  final TextEditingController controller;
  final String label;
  final String? helperText;
  final String? overrideToken;

  const JobTitleField({
    super.key,
    required this.controller,
    this.label = 'Job title',
    this.helperText,
    this.overrideToken,
  });

  @override
  ConsumerState<JobTitleField> createState() => _JobTitleFieldState();
}

class _JobTitleFieldState extends ConsumerState<JobTitleField> {
  final _focus = FocusNode();
  final _layerKey = GlobalKey();
  Timer? _debounce;
  OverlayEntry? _overlay;
  List<JobTitleHit> _hits = const [];
  bool _loading = false;
  String _lastQuery = '';
  bool _suppressNextChange = false;

  @override
  void initState() {
    super.initState();
    _focus.addListener(_onFocusChanged);
    widget.controller.addListener(_onTextChanged);
  }

  @override
  void dispose() {
    _debounce?.cancel();
    _removeOverlay();
    _focus.dispose();
    widget.controller.removeListener(_onTextChanged);
    super.dispose();
  }

  void _onFocusChanged() {
    if (!_focus.hasFocus) {
      Future.delayed(const Duration(milliseconds: 150), () {
        if (mounted) _hideOverlay();
      });
    }
  }

  void _onTextChanged() {
    if (_suppressNextChange) {
      _suppressNextChange = false;
      _lastQuery = widget.controller.text.trim();
      return;
    }

    final q = widget.controller.text.trim();
    if (q == _lastQuery) return;
    _lastQuery = q;
    _debounce?.cancel();

    if (q.length < 2) {
      _hideOverlay();
      return;
    }

    setState(() => _loading = true);

    _debounce = Timer(const Duration(milliseconds: 250), () async {
      if (!mounted) return;
      try {
        final hits = await ref.read(jobTitlesRepositoryProvider).search(
              q,
              overrideToken: widget.overrideToken,
            );
        if (!mounted) return;
        setState(() {
          _hits = hits;
          _loading = false;
        });
        _showOverlay();
      } catch (_) {
        if (!mounted) return;
        setState(() {
          _hits = const [];
          _loading = false;
        });
        _showOverlay();
      }
    });
  }

  void _showOverlay() {
    _removeOverlay();
    final box = _layerKey.currentContext?.findRenderObject() as RenderBox?;
    if (box == null) return;
    final offset = box.localToGlobal(Offset.zero);
    final width = box.size.width;
    final height = box.size.height;

    _overlay = OverlayEntry(
      builder: (context) => Positioned(
        left: offset.dx,
        top: offset.dy + height + 4,
        width: width,
        child: Material(
          elevation: 6,
          borderRadius: BorderRadius.circular(8),
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxHeight: 260),
            child: _loading
                ? const Padding(
                    padding: EdgeInsets.all(16),
                    child: Center(
                      child: SizedBox(
                        width: 20, height: 20,
                        child: CircularProgressIndicator(strokeWidth: 2),
                      ),
                    ),
                  )
                : _hits.isEmpty
                    ? ListTile(
                        dense: true,
                        leading: const Icon(Icons.check, size: 20),
                        title: Text(
                            'Use "${widget.controller.text.trim()}"'),
                        subtitle: const Text(
                            'No catalog match — keep as typed'),
                        onTap: () {
                          _hideOverlay();
                          _focus.unfocus();
                        },
                      )
                    : ListView.separated(
                        padding: EdgeInsets.zero,
                        shrinkWrap: true,
                        itemCount: _hits.length,
                        separatorBuilder: (_, __) =>
                            const Divider(height: 1),
                        itemBuilder: (_, i) {
                          final hit = _hits[i];
                          return ListTile(
                            dense: true,
                            title: Text(hit.preferred),
                            subtitle: hit.code != null
                                ? Text('ISCO ${hit.code}')
                                : null,
                            onTap: () {
                              _suppressNextChange = true;
                              widget.controller.text = hit.preferred;
                              widget.controller.selection =
                                  TextSelection.fromPosition(TextPosition(
                                      offset: hit.preferred.length));
                              _hideOverlay();
                              _focus.unfocus();
                            },
                          );
                        },
                      ),
          ),
        ),
      ),
    );
    Overlay.of(context).insert(_overlay!);
  }

  void _hideOverlay() {
    _removeOverlay();
  }

  void _removeOverlay() {
    _overlay?.remove();
    _overlay = null;
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      key: _layerKey,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        TextField(
          controller: widget.controller,
          focusNode: _focus,
          decoration: InputDecoration(
            labelText: widget.label,
            helperText: widget.helperText,
            border: const OutlineInputBorder(),
            suffixIcon: _loading
                ? const Padding(
                    padding: EdgeInsets.all(12),
                    child: SizedBox(
                      width: 18, height: 18,
                      child: CircularProgressIndicator(strokeWidth: 2),
                    ),
                  )
                : IconButton(
                    icon: const Icon(Icons.search),
                    onPressed: () => _focus.requestFocus(),
                  ),
          ),
        ),
      ],
    );
  }
}