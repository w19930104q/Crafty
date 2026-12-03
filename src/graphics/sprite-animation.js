var Crafty = require("../core/core.js");

/**@
 * #SpriteAnimation
 * @category Animation
 * @kind Component
 *
 * @trigger StartAnimation - When an animation starts playing, or is resumed from the paused state - {Reel}
 * @trigger AnimationEnd - When the animation finishes - { Reel }
 * @trigger FrameChange - Each time the frame of the current reel changes - { Reel }
 * @trigger ReelChange - When the reel changes - { Reel }
 *
 * Used to animate sprites by treating a sprite map as a set of animation frames.
 * Must be applied to an entity that has a sprite-map component.
 *
 * To define an animation, see the `reel` method.  To play an animation, see the `animate` method.
 *
 * A reel is an object that contains the animation frames and current state for an animation.  The reel object has the following properties:
 * @param id: (String) - the name of the reel
 * @param frames: (Array) - A list of frames in the format [xpos, ypos]
 * @param currentFrame: (Number) - The index of the current frame
 * @param easing: (Crafty.easing object) - The object that handles the internal progress of the animation.
 * @param duration: (Number) - The duration in milliseconds.
 *
 * Many animation related events pass a reel object as data.  As typical with events, this should be treated as read only data that might be later altered by the entity.  If you wish to preserve the data, make a copy of it.
 *
 * @see Crafty.sprite
 */
Crafty.c("SpriteAnimation", {
    /*
     * A map in which the keys are the names assigned to animations defined using
     * the component (also known as reelIDs), and the values are objects describing
     * the animation and its state.
     */
    _reels: null,

    /*
     * The reelID of the currently active reel (which is one of the elements in `this._reels`).
     * This value is `null` if no reel is active. Some of the component's actions can be invoked
     * without specifying a reel, in which case they will work on the active reel.
     */
    _currentReelId: null,

    /*
     * The currently active reel.
     * This value is `null` if no reel is active.
     */
    _currentReel: null,

    /*
     * Whether or not an animation is currently playing.
     */
    _isPlaying: false,

    /**@
     * #.animationSpeed
     * @comp SpriteAnimation
     *
     * The playback rate of the animation.  This property defaults to 1.
     */
    animationSpeed: 1,

    init: function() {
        this._reels = {};
        this._animationRunId = 0;
    },

    /**@
     * #.reel
     * @comp SpriteAnimation
     * @kind Method
     *
     * Used to define reels, to change the active reel, and to fetch the id of the active reel.
     *
     * @sign public this .reel(String reelId, Duration duration, Number fromX, Number fromY, Number frameCount[, Number rowLength])
     * Defines a reel by starting and ending position on the sprite sheet.
     * @param reelId - ID of the animation reel being created
     * @param duration - The length of the animation in milliseconds.
     * @param fromX - Starting `x` position on the sprite map (x's unit is the horizontal size of the sprite in the sprite map).
     * @param fromY - `y` position on the sprite map (y's unit is the horizontal size of the sprite in the sprite map). Remains constant through the animation.
     * @param frameCount - The number of sequential frames in the animation.  If negative, the animation will play backwards.
     * @param rowLength - The number of frames in a sprite sheet row.
     *                    The sequential frames will auto-wrap to a new row when they reach the end of the current row.
     *                    This is an optional argument that defaults to `Infinity`.
     *
     * @sign public this .reel(String reelId, Duration duration, Array frames)
     * Defines a reel by an explicit list of frames
     * @param reelId - ID of the animation reel being created
     * @param duration - The length of the animation in milliseconds.
     * @param frames - An array of arrays containing the `x` and `y` values of successive frames: [[x1,y1],[x2,y2],...] (the values are in the unit of the sprite map's width/height respectively).
     *
     * @sign public this .reel(String reelId, Duration duration, Array frames)
     * Defines a reel by an explicit list of frames with sprite names
     * @param reelId - ID of the animation reel being created
     * @param duration - The length of the animation in milliseconds.
     * @param frames - An array of strings containing the sprite names of successive frames: ['spriteName1','spriteName2',...].
     *
     * @sign public this .reel(String reelId, Duration duration, Array frames, Array|Object frameTiming)
     * Defines a reel with different hold times for individual frames.
     * @param reelId - ID of the animation reel being created
     * @param duration - The default animation duration in milliseconds.  Without timing overrides, frames share this duration equally.
     * @param frames - An array of frame positions, sprite names, or frame descriptors.
     * @param frameTiming - Optional per-frame timing.  An array of millisecond durations aligned with `frames`; an object
     *                      such as `{ durations: [300, 300, 100] }`; or `{ baseDuration: 100, multipliers: [3, 3, 1] }`.
     *                      Frame descriptors may also contain `duration`, `hold`, or `multiplier` fields.
     *
     * @sign public this .reel(String reelId)
     * Switches to the specified reel.  The sprite will be updated to that reel's current frame
     * @param reelID - the ID to switch to
     *
     * @sign public Reel .reel()
     * @return The id of the current reel
     *
     *
     * A method to handle animation reels.  Only works for sprites built with the Crafty.sprite methods.
     * See the Tween component for animation of 2D properties.
     *
     * To setup an animation reel, pass the name of the reel (used to identify the reel later), and either an
     * array of absolute sprite positions or the start x on the sprite map, the y on the sprite map and then the end x on the sprite map.
     *
     *
     * @example
     * ~~~
     * // Define a sprite-map component
     * Crafty.sprite(16, "images/sprite.png", {
     *     PlayerSprite: [0,0],
     *     PlayerIdle1: [0,1],
     *     PlayerLeftFootForward: [1,1],
     *     PlayerIdle2: [2,1],
     *     PlayerRightFootForward: [3,1]
     * });
     *
     * // Define an animation on the second row of the sprite map (fromY = 1)
     * // from the left most sprite (fromX = 0) to the fourth sprite
     * // on that row (frameCount = 4), with a duration of 1 second
     * Crafty.e("2D, DOM, SpriteAnimation, PlayerSprite").reel('PlayerRunning', 1000, 0, 1, 4);
     *
     * // This is the same animation definition, but using the alternative method
     * Crafty.e("2D, DOM, SpriteAnimation, PlayerSprite").reel('PlayerRunning', 1000, [[0, 1], [1, 1], [2, 1], [3, 1]]);
     *
     * // This is the same animation definition, but uses sprite names instead of numbers
     * Crafty.e("2D, DOM, SpriteAnimation, PlayerSprite")
     *       .reel('PlayerRunning', 1000, ['PlayerIdle1', 'PlayerLeftFootForward', 'PlayerIdle2', 'PlayerRightFootForward']);
     *
     * // Boss slash table: the first two wind-up frames hold three times a 100ms base,
     * // while the hit frame is a single 100ms flash and recovery follows.
     * Crafty.e("2D, DOM, SpriteAnimation, BossSprite")
     *       .reel('BossSlash', 400, [[0, 0], [1, 0], [2, 0], [3, 0]], {
     *           baseDuration: 100,
     *           multipliers: [3, 3, 1, 1]
     *       })
     *       .animate('BossSlash');
     * ~~~
     */
    reel: function(reelId, duration, fromX, fromY, frameCount, rowLength) {
        // @sign public this .reel()
        if (arguments.length === 0) {
            return this._currentReelId;
        }

        // @sign public this .reel(String reelID)
        if (arguments.length === 1 && typeof reelId === "string") {
            if (typeof this._reels[reelId] === "undefined") {
                throw "The specified reel " + reelId + " is undefined.";
            }
            this.pauseAnimation();
            if (this._currentReelId !== reelId) {
                this._currentReelId = reelId;
                this._currentReel = this._reels[reelId];
                // Change the visible sprite
                this._updateSprite();
                // Trigger event
                this.trigger("ReelChange", this._currentReel);
            }
            return this;
        }

        var reel, i, frameTimingArgument;
        frameTimingArgument = typeof fromX === "number" ? arguments[6] : arguments[3];

        reel = {
            id: reelId,
            frames: [],
            currentFrame: 0,
            easing: new Crafty.easing(duration),
            defaultLoops: 1,
            baseDuration: duration,
            frameDurations: null,
            frameTiming: null,
            _animationEnded: false,
            _runId: 0
        };

        reel.duration = reel.easing.duration;

        // @sign public this .reel(String reelId, Number duration, Number fromX, Number fromY, Number frameDuration)
        if (typeof fromX === "number") {
            rowLength = rowLength || Infinity;

            if (frameCount >= 0) {
                // forward animation
                for (i = 0; i < frameCount; ++i) {
                    reel.frames.push([fromX, fromY]);

                    if (++fromX >= rowLength) {
                        fromX = 0;
                        fromY++;
                    }
                }
            } else {
                // backward animation
                for (i = 0; i > frameCount; --i) {
                    reel.frames.push([fromX, fromY]);

                    if (--fromX < 0) {
                        fromX = rowLength - 1;
                        fromY--;
                    }
                }
            }
        } else if (typeof fromX === "object") {
            // @sign public this .reel(String reelId, Number duration, Array frames)
            var normalizedFrames = this._normalizeFrameList(fromX);
            reel.frames = normalizedFrames.frames;
            if (typeof frameTimingArgument === "undefined" && normalizedFrames.timing !== null) {
                frameTimingArgument = normalizedFrames.timing;
            }
        } else {
            throw "Unrecognized arguments. Please see the documentation for 'reel(...)'.";
        }

        reel.frameTiming = typeof frameTimingArgument === "undefined" ? null : frameTimingArgument;
        reel.frameDurations = this._normalizeFrameTiming(
            reel.frames,
            duration,
            frameTimingArgument
        );
        if (frameTimingArgument !== undefined && frameTimingArgument !== null) {
            reel.duration = this._sumFrameDurations(reel.frameDurations);
            reel.easing.duration = reel.duration;
        } else {
            reel.duration = duration;
        }
        this._updateFrameTiming(reel, reel.currentFrame, 0);

        this._reels[reelId] = reel;

        return this;
    },

    /**@
     * #.animate
     * @comp SpriteAnimation
     * @kind Method
     *
     * @sign public this .animate([String reelId] [, Number loopCount])
     * @param reelId - ID of the animation reel to play.  Defaults to the current reel if none is specified.
     * @param loopCount - Number of times to repeat the animation. Use -1 to repeat indefinitely.  Defaults to 1.
     *
     * Play one of the reels previously defined through `.reel(...)`. Simply pass the name of the reel. If you wish the
     * animation to play multiple times in succession, pass in the amount of times as an additional parameter.
     * To have the animation repeat indefinitely, pass in `-1`.
     *
     * If another animation is currently playing, it will be paused.
     *
     * This will always play an animation from the beginning.  If you wish to resume from the current state of a reel, use `resumeAnimation()`.
     *
     * Once an animation ends, it will remain at its last frame.
     *
     *
     * @example
     * ~~~
     * // Define a sprite-map component
     * Crafty.sprite(16, "images/sprite.png", {
     *     PlayerSprite: [0,0]
     * });
     *
     * // Play the animation across 20 frames (so each sprite in the 4 sprite animation should be seen for 5 frames) and repeat indefinitely
     * Crafty.e("2D, DOM, SpriteAnimation, PlayerSprite")
     *     .reel('PlayerRunning', 20, 0, 0, 3) // setup animation
     *     .animate('PlayerRunning', -1); // start animation
     * ~~~
     */
    animate: function(reelId, loopCount) {
        // switch to the specified reel if necessary
        if (typeof reelId === "string") this.reel(reelId);

        var currentReel = this._currentReel;

        if (typeof currentReel === "undefined" || currentReel === null) {
            throw "No reel is specified, and there is no currently active reel.";
        }

        this.pauseAnimation(); // This will pause the current animation, if one is playing

        // Handle repeats; if loopCount is undefined and reelID is a number, calling with that signature
        if (typeof loopCount === "undefined") {
            if (typeof reelId === "number") loopCount = reelId;
            else loopCount = 1;
        }

        // set the animation to the beginning
        currentReel.easing.reset();
        currentReel._animationEnded = false;
        this._animationRunId += 1;
        currentReel._runId = this._animationRunId;

        // user provided loop count.
        this.loops(loopCount);

        // trigger the necessary events and switch to the first frame
        this._setFrame(0);
        this._updateFrameTiming(currentReel, 0, currentReel.easing.clock);

        // Start the anim
        this.bind("UpdateFrame", this._animationTick);
        this._isPlaying = true;
        this.trigger("StartAnimation", currentReel);

        return this;
    },

    /**@
     * #.resumeAnimation
     * @comp SpriteAnimation
     * @kind Method
     *
     * @sign public this .resumeAnimation()
     *
     * This will resume animation of the current reel from its current state.
     * If a reel is already playing, or there is no current reel, there will be no effect.
     */
    resumeAnimation: function() {
        if (this._isPlaying === false && this._currentReel !== null) {
            // A completed timeline has already fired its single end callback for this run.
            // reelPosition(), resetAnimation(), or animate() arms a new timeline.
            if (this._currentReel._animationEnded === true) return this;
            this.bind("UpdateFrame", this._animationTick);
            this._isPlaying = true;
            this._currentReel.easing.resume();
            this.trigger("StartAnimation", this._currentReel);
        }

        return this;
    },

    /**@
     * #.pauseAnimation
     * @comp SpriteAnimation
     * @kind Method
     *
     * @sign public this .pauseAnimation(void)
     *
     * Pauses the currently playing animation, or does nothing if no animation is playing.
     */
    pauseAnimation: function() {
        if (this._isPlaying === true) {
            this.unbind("UpdateFrame", this._animationTick);
            this._isPlaying = false;
            this._reels[this._currentReelId].easing.pause();
        }

        return this;
    },

    /**@
     * #.resetAnimation
     * @comp SpriteAnimation
     * @kind Method
     *
     * @sign public this .resetAnimation()
     *
     * Resets the current animation to its initial state.  Resets the number of loops to the last specified value, which defaults to 1.
     *
     * Neither pauses nor resumes the current animation.
     */
    resetAnimation: function() {
        var currentReel = this._currentReel;
        if (currentReel === null) throw "No active reel to reset.";

        this.reelPosition(0);
        currentReel.easing.repeat(currentReel.defaultLoops);

        return this;
    },

    /**@
     * #.loops
     * @comp SpriteAnimation
     * @kind Method
     *
     * @sign public this .loops(Number loopCount)
     * @param loopCount - The number of times to play the animation
     *
     * Sets the number of times the animation will loop for.
     * If called while an animation is in progress, the current state will be considered the first loop.
     *
     * @sign public Number .loops()
     * @returns The number of loops left.  Returns 0 if no reel is active.
     */
    loops: function(loopCount) {
        if (arguments.length === 0) {
            if (this._currentReel !== null)
                return this._currentReel.easing.loops;
            else return 0;
        }

        if (this._currentReel !== null) {
            if (loopCount < 0) loopCount = Infinity;

            this._currentReel.easing.repeat(loopCount);
            this._currentReel.defaultLoops = loopCount;
        }

        return this;
    },

    /**@
     * #.reelPosition
     * @kind Method
     *
     * @comp SpriteAnimation
     *
     * @sign public this .reelPosition(Integer position)
     * Sets the position of the current reel by frame number.
     * @param position - the frame to jump to.  This is zero-indexed.  A negative values counts back from the last frame.
     *
     * @sign public this .reelPosition(Number position)
     * Sets the position of the current reel by percent progress.
     * @param position - a non-integer number between 0 and 1
     *
     * @sign public this .reelPosition(String position)
     * Jumps to the specified position.  The only currently accepted value is "end", which will jump to the end of the reel.
     *
     * @sign public Number .reelPosition()
     * @returns The current frame number
     *
     */
    reelPosition: function(position) {
        if (this._currentReel === null) throw "No active reel.";

        if (arguments.length === 0) {
            return this._currentReel.currentFrame;
        }

        var progress,
            l = this._currentReel.frames.length;

        if (position === "end") {
            position = l - 1;
        }

        if (position < 1 && position > 0) {
            progress = position;
            position = Math.floor(l * progress);
        } else {
            if (position !== Math.floor(position))
                throw "Position " + position + " is invalid.";
            if (position < 0) position = l - 1 + position;
            progress = position / l;
        }
        // cap to last frame
        position = Math.min(position, l - 1);
        position = Math.max(position, 0);

        var seekClock = 0;
        for (var seekIndex = 0; seekIndex < position; seekIndex += 1) {
            seekClock += this._currentReel.frameDurations[seekIndex];
        }
        var seekProgress = this._currentReel.duration
            ? seekClock / this._currentReel.duration
            : progress;

        // Seeking explicitly starts a new positional segment.  A later resume can finish that
        // segment once, while an ordinary pause/resume keeps the same timeline and end state.
        this._currentReel._animationEnded = false;
        this._currentReel.easing.complete = false;
        this._setProgress(seekProgress);
        this._setFrame(position);
        this._updateFrameTiming(
            this._currentReel,
            position,
            this._currentReel.easing.clock
        );

        return this;
    },

    /**@
     * #.reelFrame
     * @kind Method
     *
     * @comp SpriteAnimation
     *
     * @sign public this .reelFrame(String frameName)
     * Sets the position of the current reel by frame name.
     * @param frameName - Name in the sprite map.
     *
     * Jumps to specifed frame if the reel was created with sprite names.
     *
     */
    reelFrame: function(frameName) {
        if (this._currentReel === null) throw "No active reel.";

        var index = this._currentReel.frames.indexOf(frameName);

        if (index === -1) {
            throw "Frame name " + frameName + " is invalid.";
        }

        this.reelPosition(index);

        return this;
    },

    // Bound to "UpdateFrame".  Progresses the animation by dt, changing the frame if necessary.
    // dt is multiplied by the animationSpeed property
    _animationTick: function(frameData) {
        if (this._isPlaying !== true || this._currentReel === null) return;

        var currentReel = this._currentReel;
        var dt = typeof frameData === "number" ? frameData : frameData && frameData.dt;
        dt = (Number(dt) || 0) * this.animationSpeed;

        currentReel.easing.tick(dt);
        var frameNumber = this._getFrameIndexAtTime(currentReel, currentReel.easing.clock);

        this._setFrame(frameNumber);
        this._updateFrameTiming(currentReel, frameNumber, currentReel.easing.clock);

        if (currentReel.easing.complete === true && currentReel._animationEnded !== true) {
            currentReel._animationEnded = true;
            this.pauseAnimation();
            this.trigger("AnimationEnd", this._currentReel);
        }
    },

    // Set the current frame and update the displayed sprite
    // The actual progress for the animation must be set seperately.
    _setFrame: function(frameNumber) {
        var currentReel = this._currentReel;
        if (frameNumber === currentReel.currentFrame) return;
        currentReel.currentFrame = frameNumber;
        this._updateSprite();
        this.trigger("FrameChange", currentReel);
    },

    // Update the displayed sprite.
    _updateSprite: function() {
        var currentReel = this._currentReel;
        var frame = currentReel.frames[currentReel.currentFrame];

        // .sprite will trigger redraw
        if (typeof frame === "string") this.sprite(frame);
        else this.sprite(frame[0], frame[1]);
    },

    // Sets the internal state of the current reel's easing object
    _setProgress: function(progress, repeats) {
        this._currentReel.easing.setProgress(progress, repeats);
    },

    /**@
     * #.isPlaying
     * @comp SpriteAnimation
     * @kind Method
     *
     * @sign public Boolean .isPlaying([String reelId])
     * @param reelId - The reelId of the reel we wish to examine
     * @returns The current animation state
     *
     * Determines if the specified animation is currently playing. If no reelId is specified,
     * checks if any animation is playing.
     *
     * @example
     * ~~~
     * myEntity.isPlaying() // is any animation playing
     * myEntity.isPlaying('PlayerRunning') // is the PlayerRunning animation playing
     * ~~~
     */
    isPlaying: function(reelId) {
        if (!this._isPlaying) return false;
        if (!reelId) return !!this._currentReelId;
        return this._currentReelId === reelId;
    },

    /**@
     * #.getReel
     * @comp SpriteAnimation
     * @kind Method
     *
     * @sign public Reel .getReel()
     * @returns The current reel, or null if there is no active reel
     *
     * @sign public Reel .getReel(reelId)
     * @param reelId - The id of the reel to fetch.
     * @returns The specified reel, or `undefined` if no such reel exists.
     *
     */
    getReel: function(reelId) {
        if (arguments.length === 0) {
            if (!this._currentReelId) return null;
            reelId = this._currentReelId;
        }

        return this._reels[reelId];
    },
    setFrameTiming: function(frameTiming) {
        var currentReel = this._currentReel;
        if (currentReel === null) throw "No active reel.";

        currentReel.frameTiming = frameTiming;
        currentReel.frameDurations = this._normalizeFrameTiming(
            currentReel.frames,
            currentReel.baseDuration,
            frameTiming
        );
        currentReel.duration = this._sumFrameDurations(currentReel.frameDurations);
        currentReel.easing.duration = currentReel.duration;
        this._updateFrameTiming(currentReel, currentReel.currentFrame, currentReel.easing.clock);

        return this;
    },

    frameDurations: function(durations) {
        return this.setFrameTiming(durations);
    },

    setFrameDurations: function(durations) {
        return this.setFrameTiming({ durations: durations });
    },

    reelFrameDurations: function(durations) {
        return this.setFrameTiming(durations);
    },

    _normalizeFrameList: function(frames) {
        var normalizedFrames = [];
        var extractedTiming = new Array(frames.length);
        var hasTiming = false;
        var i, frame, holdTime, multiplier;

        for (i = 0; i < frames.length; i += 1) {
            frame = frames[i];

            if (frame === null || typeof frame !== "object" || Array.isArray(frame)) {
                normalizedFrames.push(frame);
                continue;
            }

            holdTime = this._firstFiniteNumber(
                frame.duration,
                frame.frameDuration,
                frame.hold,
                frame.holdTime,
                frame.time,
                frame.ms
            );
            multiplier = this._firstFiniteNumber(
                frame.multiplier,
                frame.scale,
                frame.factor,
                frame.speed
            );

            if (holdTime !== undefined) {
                extractedTiming[i] = Math.max(0, holdTime);
                hasTiming = true;
            } else if (multiplier !== undefined) {
                extractedTiming[i] = { multiplier: multiplier };
                hasTiming = true;
            }

            if (Array.isArray(frame.frame)) {
                normalizedFrames.push(frame.frame);
            } else if (Array.isArray(frame.position)) {
                normalizedFrames.push(frame.position);
            } else if (typeof frame.frameName === "string") {
                normalizedFrames.push(frame.frameName);
            } else if (typeof frame.sprite === "string") {
                normalizedFrames.push(frame.sprite);
            } else if (typeof frame.name === "string") {
                normalizedFrames.push(frame.name);
            } else if (typeof frame.x === "number" && typeof frame.y === "number") {
                normalizedFrames.push([frame.x, frame.y]);
            } else {
                normalizedFrames.push(frame);
            }
        }

        return {
            frames: normalizedFrames,
            timing: hasTiming ? extractedTiming : null
        };
    },

    _normalizeFrameTiming: function(frames, duration, frameTiming) {
        var frameCount = frames.length;
        var defaultDuration = duration / frameCount;

        if (typeof frameTiming === "undefined" || frameTiming === null) {
            return this._repeatNumber(defaultDuration, frameCount);
        }

        if (typeof frameTiming === "function") {
            return frames.map(function(frame, index) {
                var value = Number(frameTiming(index, frame));
                return isFinite(value) && value >= 0 ? value : 0;
            });
        }

        if (Array.isArray(frameTiming)) {
            if (frameTiming.length !== frameCount) {
                throw "Frame timing array must contain one entry for each reel frame.";
            }
            return frameTiming.map(function(value) {
                return this._frameDurationFromTimingValue(value, defaultDuration);
            }, this);
        }

        if (typeof frameTiming === "object") {
            var explicitDurations =
                frameTiming.durations ||
                frameTiming.frameDurations ||
                frameTiming.frameTimes ||
                frameTiming.times;

            if (Array.isArray(explicitDurations)) {
                if (explicitDurations.length !== frameCount) {
                    throw "Frame duration array must contain one entry for each reel frame.";
                }
                return explicitDurations.map(function(value) {
                    return this._frameDurationFromTimingValue(value, defaultDuration);
                }, this);
            }

            var multipliers =
                frameTiming.multipliers ||
                frameTiming.frameMultipliers ||
                frameTiming.weights;

            if (Array.isArray(multipliers)) {
                var baseDuration = this._firstFiniteNumber(
                    frameTiming.baseDuration,
                    frameTiming.baseFrameDuration
                );
                if (baseDuration === undefined) baseDuration = defaultDuration;
                return multipliers.map(function(multiplier) {
                    var value = Number(multiplier);
                    return isFinite(value) && value >= 0 ? baseDuration * value : 0;
                });
            }

            if (typeof frameTiming.frameDuration === "number" && isFinite(frameTiming.frameDuration)) {
                return this._repeatNumber(Math.max(0, frameTiming.frameDuration), frameCount);
            }

            var indexedDurations = this._repeatNumber(defaultDuration, frameCount);
            var hasIndexedTiming = false;
            Object.keys(frameTiming).forEach(function(key) {
                var index = parseInt(key, 10);
                var value = Number(frameTiming[key]);
                if (index >= 0 && index < frameCount && isFinite(value) && value >= 0) {
                    indexedDurations[index] = defaultDuration * value;
                    hasIndexedTiming = true;
                }
            }, this);

            if (hasIndexedTiming) return indexedDurations;
        }

        throw "Unrecognized frame timing argument.";
    },

    _frameDurationFromTimingValue: function(value, defaultDuration) {
        if (typeof value === "number" && isFinite(value) && value >= 0) return value;

        if (typeof value === "string") {
            var parsed = parseFloat(value);
            if (isFinite(parsed) && parsed >= 0) return parsed;
        }

        if (value && typeof value === "object") {
            var duration = this._firstFiniteNumber(
                value.duration,
                value.frameDuration,
                value.hold,
                value.holdTime,
                value.time,
                value.ms
            );
            if (duration !== undefined) return Math.max(0, duration);

            var multiplier = this._firstFiniteNumber(
                value.multiplier,
                value.scale,
                value.factor,
                value.speed
            );
            if (multiplier !== undefined) return Math.max(0, defaultDuration * multiplier);
        }

        return 0;
    },

    _firstFiniteNumber: function() {
        for (var i = 0; i < arguments.length; i += 1) {
            var value = Number(arguments[i]);
            if (isFinite(value)) return value;
        }
        return undefined;
    },

    _repeatNumber: function(value, count) {
        var result = new Array(count);
        for (var i = 0; i < count; i += 1) result[i] = value;
        return result;
    },

    _sumFrameDurations: function(frameDurations) {
        var total = 0;
        for (var i = 0; i < frameDurations.length; i += 1) total += frameDurations[i];
        return total;
    },

    _getFrameIndexAtTime: function(reel, time) {
        var frameDurations = reel.frameDurations;
        var elapsed = 0;
        var frameEnd;
        var i;

        time = Math.max(0, Math.min(time, reel.duration));

        for (i = 0; i < frameDurations.length; i += 1) {
            frameEnd = elapsed + frameDurations[i];
            if (time < frameEnd || i === frameDurations.length - 1) return i;
            elapsed = frameEnd;
        }

        return frameDurations.length - 1;
    },

    _updateFrameTiming: function(reel, frameNumber, clock) {
        var frameDurations = reel.frameDurations;
        if (!frameDurations || frameDurations.length === 0) return;

        frameNumber = Math.max(0, Math.min(frameNumber, frameDurations.length - 1));

        var frameStart = 0;
        for (var i = 0; i < frameNumber; i += 1) frameStart += frameDurations[i];

        var frameDuration = frameDurations[frameNumber];
        var frameElapsed = Math.max(0, Math.min(clock - frameStart, frameDuration));
        var frameRemaining = Math.max(0, frameDuration - frameElapsed);

        reel.frameIndex = frameNumber;
        reel.frameDuration = frameDuration;
        reel.frameElapsed = frameElapsed;
        reel.frameRemaining = frameRemaining;
        reel.frameTimeRemaining = frameRemaining;
        reel.remaining = frameRemaining;
        reel.remainingTime = frameRemaining;
        reel.timeRemaining = frameRemaining;
        reel.elapsed = clock;
        reel.currentTime = clock;
        reel.loopElapsed = clock;
        reel.remainingDuration = Math.max(0, reel.duration - clock);
        reel.totalRemaining = reel.remainingDuration;
    },

    getFrameRemaining: function() {
        return this._currentReel === null ? 0 : this._currentReel.frameRemaining;
    },

    getRemainingDuration: function() {
        return this._currentReel === null ? 0 : this._currentReel.remainingDuration;
    }
});
