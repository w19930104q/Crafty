(function() {
  var module = QUnit.module;
  var test = QUnit.test;

  module("Scenes");

  test("Scene calling", function(_) {
    var x = 0;
    var sceneInit = function() {
      x = 13;
    };
    Crafty.scene("test-call", sceneInit);
    Crafty.scene("test-call");
    _.strictEqual(x, 13, "Scene called succesfully.");
  });

  test("Scene parameters", function(_) {
    var x = 0;
    var paramTaker = function(y) {
      x = y;
    };
    Crafty.scene("test-param", paramTaker);
    Crafty.scene("test-param", 11);
    _.strictEqual(x, 11, "Scene called succesfully with parameter.");
  });

  test("Calling a scene destroys 2D entities", function(_) {
    Crafty.e("2D");
    var sceneInit = function() {};
    Crafty.scene("test-destroy", sceneInit);
    Crafty.scene("test-destroy");
    var l = Crafty("2D").length;
    _.strictEqual(l, 0, "2D entity destroyed on scene change.");
  });

  test("Calling a scene doesn't destroy 2D entities with Persist", function(_) {
    Crafty.e("2D, Persist");
    var sceneInit = function() {};
    Crafty.scene("test-persist", sceneInit);
    Crafty.scene("test-persist");
    var l = Crafty("2D").length;
    _.strictEqual(l, 1, "Persist entity remains on scene change.");
  });

  test("Scene uninit function called", function(_) {
    var x = 0;
    var y = 0;
    var sceneInit = function() {
      x = 13;
    };
    var sceneUninit = function() {
      x = 20;
    };
    var sceneGame = function() {
      y = 5;
    };
    Crafty.defineScene("test-uninit", sceneInit, sceneUninit);
    Crafty.defineScene("game", sceneGame);
    Crafty.enterScene("test-uninit");
    Crafty.enterScene("game");
    _.strictEqual(
      x,
      20,
      "Uninit scene called successfully when chanced to another scene"
    );
  });

  function sortedIds(selector) {
    return Crafty(selector)
      .toArray()
      .slice()
      .sort(function(a, b) {
        return a - b;
      });
  }

  function namedEntity(name) {
    return Crafty("2D")
      .get()
      .filter(function(entity) {
        return entity.getName() === name;
      })[0];
  }

  test("Unknown scene name preserves the current stage and input", function(_) {
    var oldName = "atomic-missing-old";
    var missingName = "atomic-missing-target";
    var nextName = "atomic-missing-next";
    var cameraName = "atomic-missing-camera";
    var playerName = "atomic-missing-player";
    var nextPlayerName = "atomic-missing-next-player";
    var events = [];
    var keyCalls = 0;
    var probeCalls = 0;
    var resetCalls = 0;
    var errors = [];
    var originalError = Crafty.error;
    var originalReset = Crafty.viewport.reset;

    var onSceneDestroy = function(event) {
      events.push({ type: "SceneDestroy", data: event });
    };
    var onSceneChange = function(event) {
      events.push({ type: "SceneChange", data: event });
    };
    var onKeyDown = function(event) {
      if (event.key === Crafty.keys.F12) keyCalls++;
    };
    var onProbe = function() {
      probeCalls++;
    };

    Crafty.defineScene(oldName, function() {
      Crafty.e("2D, Persist")
        .setName(cameraName)
        .attr({ x: 100, y: 200, w: 40, h: 40 });
      Crafty.e("2D")
        .setName(playerName)
        .attr({ x: 10, y: 20, w: 32, h: 48 });
    });
    Crafty.enterScene(oldName);

    var oldIds = sortedIds("2D");
    var player = namedEntity(playerName);
    var camera = namedEntity(cameraName);

    player.bind("AtomicProbe", onProbe);
    Crafty.bind("SceneDestroy", onSceneDestroy);
    Crafty.bind("SceneChange", onSceneChange);
    Crafty.bind("KeyDown", onKeyDown);
    Crafty.error = function(message) {
      errors.push(message);
    };
    Crafty.viewport.reset = function() {
      resetCalls++;
    };
    Crafty.viewport._x = 123;
    Crafty.viewport._y = 456;

    Crafty.s("Keyboard").triggerKey("KeyUp", {
      eventName: "KeyUp",
      key: Crafty.keys.F12
    });
    Crafty.s("Keyboard").triggerKey("KeyDown", {
      eventName: "KeyDown",
      key: Crafty.keys.F12
    });
    _.strictEqual(keyCalls, 1, "Keyboard input works before the failed lookup");

    try {
      Crafty.enterScene(missingName);

      _.strictEqual(Crafty._current, oldName, "Current scene name is retained");
      _.deepEqual(sortedIds("2D"), oldIds, "Entity set is unchanged");
      _.strictEqual(Crafty.viewport._x, 123, "Viewport x is retained");
      _.strictEqual(Crafty.viewport._y, 456, "Viewport y is retained");
      _.strictEqual(events.length, 0, "No scene lifecycle event is emitted for a missing scene");
      _.strictEqual(resetCalls, 0, "Viewport is not reset for a missing scene");
      _.strictEqual(errors.length, 1, "The missing scene is logged");
      _.ok(
        String(errors[0]).indexOf(missingName) !== -1,
        "Error names the missing scene"
      );

      player.trigger("AtomicProbe");
      _.strictEqual(probeCalls, 1, "Existing entity event listener remains active");

      Crafty.s("Keyboard").triggerKey("KeyUp", {
        eventName: "KeyUp",
        key: Crafty.keys.F12
      });
      Crafty.s("Keyboard").triggerKey("KeyDown", {
        eventName: "KeyDown",
        key: Crafty.keys.F12
      });
      _.strictEqual(keyCalls, 2, "Keyboard input remains active after the failed lookup");

      Crafty.defineScene(nextName, function(data) {
        Crafty.e("2D")
          .setName(nextPlayerName)
          .attr({ x: 77, y: 88 });
        this.atomicSceneData = data;
      });
      Crafty.viewport.reset = originalReset;
      Crafty.error = originalError;
      Crafty.enterScene(nextName, { ok: true });

      _.strictEqual(Crafty._current, nextName, "A later valid scene starts");
      _.deepEqual(
        events.map(function(event) {
          return event.type;
        }),
        ["SceneDestroy", "SceneChange"],
        "Successful switch keeps the existing event order"
      );
      _.strictEqual(events[0].data.newScene, nextName, "SceneDestroy payload");
      _.strictEqual(events[1].data.oldScene, oldName, "SceneChange old scene payload");
      _.strictEqual(events[1].data.newScene, nextName, "SceneChange new scene payload");
      _.deepEqual(Crafty.atomicSceneData, { ok: true }, "Scene data is passed");

      var nextIds = sortedIds("2D");
      _.ok(nextIds.indexOf(camera.getId()) !== -1, "Persist camera survives the valid switch");
      _.ok(nextIds.indexOf(player.getId()) === -1, "Ordinary old player is destroyed");
      _.ok(namedEntity(nextPlayerName), "Valid scene creates its player");
    } finally {
      Crafty.unbind("SceneDestroy", onSceneDestroy);
      Crafty.unbind("SceneChange", onSceneChange);
      Crafty.unbind("KeyDown", onKeyDown);
      player.unbind("AtomicProbe", onProbe);
      Crafty.error = originalError;
      Crafty.viewport.reset = originalReset;
      Crafty.s("Keyboard").triggerKey("KeyUp", {
        eventName: "KeyUp",
        key: Crafty.keys.F12
      });
    }
  });

  test("Failing scene initialization rolls back the partially switched stage", function(_) {
    var oldName = "atomic-rollback-old";
    var brokenName = "atomic-rollback-broken";
    var recoveryName = "atomic-rollback-recovery";
    var cameraName = "atomic-rollback-camera";
    var playerName = "atomic-rollback-player";
    var partialName = "atomic-rollback-partial";
    var recoveryPlayerName = "atomic-rollback-recovery-player";
    var events = [];
    var probeCalls = 0;
    var partialId = null;
    var thrownError = null;

    var onSceneDestroy = function(event) {
      events.push({ type: "SceneDestroy", data: event });
    };
    var onSceneChange = function(event) {
      events.push({ type: "SceneChange", data: event });
    };
    var onProbe = function() {
      probeCalls++;
    };

    Crafty.defineScene(oldName, function() {
      Crafty.e("2D, Persist")
        .setName(cameraName)
        .attr({ x: 210, y: 300, w: 40, h: 40 });
      Crafty.e("2D")
        .setName(playerName)
        .attr({ x: 11, y: 22, w: 32, h: 48 });
    });
    Crafty.enterScene(oldName);

    var oldIds = sortedIds("2D");
    var player = namedEntity(playerName);
    var camera = namedEntity(cameraName);
    var viewportBefore = {
      x: Crafty.viewport._x,
      y: Crafty.viewport._y
    };

    player.bind("AtomicRollbackProbe", onProbe);
    Crafty.bind("SceneDestroy", onSceneDestroy);
    Crafty.bind("SceneChange", onSceneChange);

    Crafty.defineScene(brokenName, function() {
      var partial = Crafty.e("2D")
        .setName(partialName)
        .attr({ x: 9, y: 9 });
      partialId = partial.getId();
      throw new Error("atomic rollback initialization failure");
    });

    try {
      Crafty.enterScene(brokenName);
    } catch (error) {
      thrownError = error;
    }

    _.ok(thrownError instanceof Error, "Initialization error is propagated");
    _.ok(
      /atomic rollback initialization failure/.test(thrownError.message),
      "Original initialization error is retained"
    );
    _.strictEqual(Crafty._current, oldName, "Current scene rolls back");
    _.deepEqual(sortedIds("2D"), oldIds, "Entity set rolls back");
    _.strictEqual(Crafty.viewport._x, viewportBefore.x, "Viewport x rolls back");
    _.strictEqual(Crafty.viewport._y, viewportBefore.y, "Viewport y rolls back");
    _.strictEqual(Crafty(partialId).length, 0, "Partially created entity is removed");
    _.strictEqual(Crafty(player.getId()), player, "Original entity object is restored");

    player.trigger("AtomicRollbackProbe");
    _.strictEqual(probeCalls, 1, "Original entity event listener is restored");
    _.deepEqual(
      events.map(function(event) {
        return event.type;
      }),
      ["SceneDestroy", "SceneChange"],
      "Failed attempt keeps the existing pre-initialization event order"
    );

    Crafty.defineScene(recoveryName, function() {
      Crafty.e("2D")
        .setName(recoveryPlayerName)
        .attr({ x: 88, y: 99 });
    });
    Crafty.enterScene(recoveryName);

    _.strictEqual(Crafty._current, recoveryName, "A valid scene can follow the failed attempt");
    var recoveryIds = sortedIds("2D");
    _.ok(recoveryIds.indexOf(camera.getId()) !== -1, "Persist camera remains after recovery");
    _.ok(recoveryIds.indexOf(player.getId()) === -1, "Rolled-back ordinary player is replaced");
    _.ok(namedEntity(recoveryPlayerName), "Recovery scene creates its player");
    _.deepEqual(
      events.map(function(event) {
        return event.type;
      }),
      ["SceneDestroy", "SceneChange", "SceneDestroy", "SceneChange"],
      "Later successful switch appends the normal event pair"
    );

    Crafty.unbind("SceneDestroy", onSceneDestroy);
    Crafty.unbind("SceneChange", onSceneChange);
    player.unbind("AtomicRollbackProbe", onProbe);
  });

  test("Rollback restores camera follow bindings", function(_) {
    if (typeof Crafty.viewport.follow !== "function") {
      _.ok(true, "Headless viewport does not provide camera follow");
      return;
    }

    var oldName = "atomic-follow-old";
    var brokenName = "atomic-follow-broken";
    var cameraName = "atomic-follow-camera";
    var originalClamp = Crafty.viewport.clampToEntities;
    var thrownError = null;

    Crafty.viewport.clampToEntities = false;
    Crafty.defineScene(oldName, function() {
      Crafty.e("2D, Persist")
        .setName(cameraName)
        .attr({ x: 200, y: 300, w: 40, h: 40 });
    });
    Crafty.enterScene(oldName);

    var camera = namedEntity(cameraName);
    Crafty.viewport.follow(camera, 0, 0);
    var followedX = Crafty.viewport._x;
    var followedY = Crafty.viewport._y;

    _.ok(
      followedX !== 0 || Crafty.viewport.width === 0,
      "Camera follow positions the viewport"
    );

    Crafty.defineScene(brokenName, function() {
      throw new Error("atomic follow rollback failure");
    });

    try {
      Crafty.enterScene(brokenName);
    } catch (error) {
      thrownError = error;
    }

    _.ok(thrownError instanceof Error, "Follow test initialization error propagates");
    _.ok(
      /atomic follow rollback failure/.test(thrownError.message),
      "Follow test retains the original error"
    );
    _.strictEqual(Crafty._current, oldName, "Follow test current scene rolls back");
    _.strictEqual(Crafty.viewport._x, followedX, "Follow camera x rolls back");
    _.strictEqual(Crafty.viewport._y, followedY, "Follow camera y rolls back");

    var xBeforeMove = Crafty.viewport._x;
    camera.x += 10;
    _.notStrictEqual(
      Crafty.viewport._x,
      xBeforeMove,
      "Restored follow listener updates the camera when the target moves"
    );

    Crafty.viewport.clampToEntities = originalClamp;
    Crafty.viewport.reset();
  });
})();
