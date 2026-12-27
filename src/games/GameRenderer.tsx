import React from 'react';
import type { GameEngineProps } from '../types/game';
import { BoardStrategyFamily } from './engines/BoardStrategyFamily';
import { CardChanceFamily } from './engines/CardChanceFamily';
import { FlightActionFamily } from './engines/FlightActionFamily';
import { GridPuzzleFamily } from './engines/GridPuzzleFamily';
import { MathLogicFamily } from './engines/MathLogicFamily';
import { MemorySequenceFamily } from './engines/MemorySequenceFamily';
import { PaddleFamily } from './engines/PaddleFamily';
import { ReflexTargetFamily } from './engines/ReflexTargetFamily';
import { SnakeFamily } from './engines/SnakeFamily';
import { WordTriviaFamily } from './engines/WordTriviaFamily';

export const GameRenderer: React.FC<GameEngineProps> = (props) => {
  switch (props.game.engine) {
    case 'snake':
      return <SnakeFamily {...props} />;
    case 'paddle':
      return <PaddleFamily {...props} />;
    case 'flight':
      return <FlightActionFamily {...props} />;
    case 'reflex':
      return <ReflexTargetFamily {...props} />;
    case 'grid_puzzle':
      return <GridPuzzleFamily {...props} />;
    case 'board':
      return <BoardStrategyFamily {...props} />;
    case 'memory':
      return <MemorySequenceFamily {...props} />;
    case 'word':
      return <WordTriviaFamily {...props} />;
    case 'math':
      return <MathLogicFamily {...props} />;
    case 'cards':
      return <CardChanceFamily {...props} />;
    default:
      return null;
  }
};
